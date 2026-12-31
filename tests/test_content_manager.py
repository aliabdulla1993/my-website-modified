import base64
import http.client
import json
import tempfile
import threading
import unittest
from html.parser import HTMLParser
from pathlib import Path
from unittest.mock import patch
from urllib.parse import urlsplit

import content_manager as manager


def upload(role, name, data):
    return {"role": role, "name": name, "data": base64.b64encode(data).decode("ascii")}


class PublisherTests(unittest.TestCase):
    def setUp(self):
        self.temporary = tempfile.TemporaryDirectory()
        self.addCleanup(self.temporary.cleanup)
        self.base = Path(self.temporary.name)
        self.publisher = manager.Publisher(manager.ROOT, self.base / "private", self.base / "public")
        self.fields = {"title": "Sample project", "summary": "Description", "category": "Automation"}

    def test_empty_site_contains_no_content_or_broken_local_page_links(self):
        catalog = self.publisher.build()
        self.assertEqual([catalog[key] for key in ("projects", "blogs", "courses", "tools")], [[], [], [], []])
        self.assertFalse((self.publisher.output / "scripts").exists())
        self.assertFalse((self.publisher.output / "content_manager.py").exists())
        output = self.publisher.output

        class Links(HTMLParser):
            def handle_starttag(self, tag, attrs):
                attributes = dict(attrs)
                for key in ("href", "src"):
                    value = attributes.get(key, "")
                    parsed = urlsplit(value)
                    if value and not parsed.scheme and not parsed.netloc and parsed.path:
                        self_outer.assertTrue((output / parsed.path).is_file(), value)

        self_outer = self
        for page in manager.PAGES:
            with self.subTest(page=page):
                Links().feed((output / page).read_text(encoding="utf-8"))

    def test_draft_publish_edit_preview_unpublish_delete(self):
        source = upload("script", "example.py", b"print('hello')\n")
        item = self.publisher.save("projects", "", self.fields, [source], "draft")
        self.publisher.build()
        self.assertNotIn("Sample project", (self.publisher.output / "assets/js/catalog-data.js").read_text())
        self.assertFalse(list(self.publisher.output.rglob("*.py")))
        item = self.publisher.save("projects", item["id"], self.fields, [], "publish")
        catalog = self.publisher.build()
        self.assertEqual(catalog["projects"][0]["title"], "Sample project")
        public_script = self.publisher.output / catalog["projects"][0]["downloadUrl"]
        self.assertEqual(public_script.read_bytes(), b"print('hello')\n")
        edited = dict(self.fields, title="Private revision")
        self.publisher.save("projects", item["id"], edited, [], "draft")
        self.assertEqual(self.publisher.build()["projects"][0]["title"], "Sample project")
        preview = self.base / "preview"
        self.assertEqual(self.publisher.build(("projects", item["id"]), preview)["projects"][0]["title"], "Private revision")
        self.assertNotIn("Private revision", (self.publisher.output / "assets/js/catalog-data.js").read_text())
        self.publisher.save("projects", item["id"], edited, [], "unpublish")
        self.assertFalse(public_script.exists())
        self.assertEqual(self.publisher.build()["projects"], [])
        self.publisher.delete("projects", item["id"])
        self.assertEqual(self.publisher.items(), [])

    def test_article_markdown_escapes_html_and_unsafe_links(self):
        body = "# Title\n\n<script>alert(1)</script> **bold** [bad](javascript:alert)\n\n- first\n- second\n\n```\n<a>\n```"
        item = self.publisher.save("articles", "", dict(self.fields, body=body), [], "publish")
        article = self.publisher.build()["blogs"][0]
        self.assertEqual(article["id"], item["id"])
        self.assertIn("&lt;script&gt;", article["bodyHtml"])
        self.assertIn("<strong>bold</strong>", article["bodyHtml"])
        self.assertIn("<ul>", article["bodyHtml"])
        self.assertIn("&lt;a&gt;", article["bodyHtml"])
        self.assertNotIn('href="javascript:', article["bodyHtml"])

    def test_article_lifecycle_and_uploaded_images(self):
        image = upload("article_image", "diagram.png", b"\x89PNG\r\n\x1a\nillustrative")
        draft = dict(self.fields, body="![Diagram](media:diagram.png)")
        item = self.publisher.save("articles", "", draft, [image], "draft")
        self.assertEqual(self.publisher.build()["blogs"], [])
        self.publisher.save("articles", item["id"], draft, [], "publish")
        article = self.publisher.build()["blogs"][0]
        self.assertIn('<img src="assets/published/articles/', article["bodyHtml"])
        revision = dict(draft, title="Updated article")
        self.publisher.save("articles", item["id"], revision, [], "draft")
        self.assertEqual(self.publisher.build()["blogs"][0]["title"], draft["title"])
        self.publisher.save("articles", item["id"], revision, [], "publish")
        self.assertEqual(self.publisher.build()["blogs"][0]["title"], "Updated article")
        self.publisher.save("articles", item["id"], revision, [], "unpublish")
        self.assertEqual(self.publisher.build()["blogs"], [])
        self.assertFalse(list((self.publisher.output / "assets/published").rglob("*.png")))
        self.publisher.delete("articles", item["id"])
        self.assertEqual(self.publisher.items(), [])

    def test_video_and_python_uploads_are_published_without_execution(self):
        marker = self.base / "executed.txt"
        script = upload("script", "script.py", f"open({str(marker)!r}, 'w').write('executed')".encode())
        video = upload("video", "demo.mp4", b"\x00\x00\x00\x18ftypisom")
        thumbnail = upload("thumbnail", "image.png", b"\x89PNG\r\n\x1a\nillustrative")
        item = self.publisher.save("projects", "", self.fields, [script, video, thumbnail], "publish")
        project = self.publisher.build()["projects"][0]
        self.assertEqual((self.publisher.output / project["videoUrl"]).read_bytes(), b"\x00\x00\x00\x18ftypisom")
        self.assertTrue((self.publisher.output / project["downloadUrl"]).is_file())
        self.assertFalse(marker.exists())
        self.assertEqual(item["published"]["title"], self.fields["title"])

    def test_existing_conceptual_visual_framework_is_publishable(self):
        data = '{"elements":[{"name":"Sample beam","parameters":[{"name":"Mark","value":""}]}]}'
        fields = dict(self.fields, visualType="bim-audit", visualData=data)
        self.publisher.save("projects", "", fields, [], "publish")
        self.assertEqual(self.publisher.build()["projects"][0]["visual"]["type"], "bim-audit")
        bad = dict(self.fields, visualType="quantity-summary", visualData='{"rows":[{"grade":"A","volume":NaN}],"summary":[]}')
        with self.assertRaises(manager.ValidationError):
            self.publisher.save("projects", "", bad, [], "draft")

    def test_validation_and_collision(self):
        first = self.publisher.save("projects", "", self.fields, [], "draft")
        second = self.publisher.save("projects", "", self.fields, [], "draft")
        self.assertNotEqual(first["id"], second["id"])
        for invalid in (
            upload("thumbnail", "image.png", b"not a png"),
            upload("script", "../bad.py", b"pass"),
            upload("attachment", "bad.html", b"<script>"),
            upload("script", "bad.py", b"\x00"),
        ):
            with self.subTest(invalid=invalid), self.assertRaises(manager.ValidationError):
                self.publisher.save("projects", first["id"], self.fields, [invalid], "draft")
        for value in ("javascript:alert(1)", "https://example.com/\n", "https://bad\\example.com", "https://[bad"):
            with self.subTest(value=value), self.assertRaises(manager.ValidationError):
                manager.checked_url(value)
        with self.assertRaises(manager.ValidationError):
            self.publisher.save("projects", first["id"], dict(self.fields, date="2026-02-31"), [], "draft")

    def test_only_managed_files_are_removed(self):
        self.publisher.build()
        unrelated = self.publisher.output / "keep.txt"
        unrelated.write_text("keep")
        self.publisher.build()
        self.assertEqual(unrelated.read_text(), "keep")
        manifest = self.publisher.output / ".publisher-manifest.json"
        manifest.write_text(json.dumps(["../keep.txt"]))
        with self.assertRaises(manager.ValidationError):
            self.publisher.build()
        self.assertEqual(unrelated.read_text(), "keep")

    def test_existing_unmanaged_file_is_not_overwritten(self):
        self.publisher.build()
        image = upload("thumbnail", "test.png", b"\x89PNG\r\n\x1a\nillustrative")
        item = self.publisher.save("projects", "", self.fields, [image], "draft")
        stored = item["draft"]["assets"][0]["stored"]
        unmanaged = self.publisher.output / "assets/published/projects" / item["id"] / stored
        unmanaged.parent.mkdir(parents=True)
        unmanaged.write_text("untouched")
        with self.assertRaises(manager.ValidationError):
            self.publisher.save("projects", item["id"], self.fields, [], "publish")
        self.assertEqual(unmanaged.read_text(), "untouched")
        self.assertIsNone(self.publisher.get("projects", item["id"])["published"])

    def test_missing_published_media_fails_without_overwriting_output(self):
        image = upload("thumbnail", "test.png", b"\x89PNG\r\n\x1a\nillustrative")
        item = self.publisher.save("projects", "", self.fields, [image], "publish")
        before = (self.publisher.output / "assets/js/catalog-data.js").read_bytes()
        stored = item["published"]["assets"][0]["stored"]
        (self.publisher.item_path("projects", item["id"]).parent / "files" / stored).unlink()
        with self.assertRaises(manager.ValidationError):
            self.publisher.build()
        self.assertEqual((self.publisher.output / "assets/js/catalog-data.js").read_bytes(), before)

    def test_build_skips_unchanged_files_and_rolls_back_applied_changes(self):
        self.publisher.build()
        original_write = manager.atomic_write
        favicon = self.publisher.output / "assets/img/favicon.png"

        def block_unchanged(path, data):
            if path == favicon:
                raise PermissionError("locked unchanged file")
            return original_write(path, data)

        with patch.object(manager, "atomic_write", side_effect=block_unchanged):
            self.publisher.build()

        before = {path: path.read_bytes() for path in self.publisher.output.rglob("*") if path.is_file()}
        state = {"writes": 0}

        def fail_second_public_write(path, data):
            if self.publisher.output in path.parents:
                state["writes"] += 1
                if state["writes"] == 2:
                    raise PermissionError("simulated publication failure")
            return original_write(path, data)

        with patch.object(manager, "atomic_write", side_effect=fail_second_public_write):
            with self.assertRaises(PermissionError):
                self.publisher.save("projects", "", self.fields, [], "publish")
        after = {path: path.read_bytes() for path in self.publisher.output.rglob("*") if path.is_file()}
        self.assertEqual(after, before)
        self.assertEqual(self.publisher.items(), [])


class ServerTests(unittest.TestCase):
    def test_local_host_origin_and_token_checks(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            publisher = manager.Publisher(manager.ROOT, root / "private", root / "public")
            server = manager.ManagerServer(("127.0.0.1", 0), publisher, root / "preview")
            thread = threading.Thread(target=server.serve_forever, daemon=True)
            thread.start()
            try:
                port = server.server_port
                conn = http.client.HTTPConnection("127.0.0.1", port, timeout=5)
                conn.request("GET", "/api/session", headers={"Host": "attacker.example"})
                self.assertEqual(conn.getresponse().status, 403)
                conn.request("POST", "/api/save", body="{}", headers={
                    "Host": f"127.0.0.1:{port}", "Origin": "https://attacker.example",
                    "Content-Type": "application/json", "X-CSRF-Token": server.token,
                })
                self.assertEqual(conn.getresponse().status, 403)
                conn.request("GET", "/api/session")
                response = conn.getresponse()
                self.assertEqual(response.status, 200)
                self.assertEqual(response.getheader("Cross-Origin-Resource-Policy"), "same-origin")
                self.assertEqual(json.loads(response.read())["token"], server.token)
                conn.request("GET", "/api/items", headers={"Sec-Fetch-Site": "cross-site"})
                self.assertEqual(conn.getresponse().status, 403)
                conn.request("POST", "/api/save", body="{}", headers={
                    "Origin": f"http://127.0.0.1:{port}", "Content-Type": "application/json",
                    "X-CSRF-Token": "wrong",
                })
                self.assertEqual(conn.getresponse().status, 403)
                payload = json.dumps({"kind": "projects", "fields": {"title": "Draft"}, "action": "draft"})
                conn.request("POST", "/api/save", body=payload, headers={
                    "Origin": f"http://127.0.0.1:{port}", "Content-Type": "application/json",
                    "X-CSRF-Token": server.token,
                })
                response = conn.getresponse()
                self.assertEqual(response.status, 200)
                self.assertEqual(json.loads(response.read())["item"]["draft"]["title"], "Draft")
                conn.request("POST", "/api/preview", body="{}", headers={
                    "Origin": f"http://127.0.0.1:{port}", "Content-Type": "application/json",
                    "X-CSRF-Token": server.token,
                })
                response = conn.getresponse()
                self.assertEqual(response.status, 200)
                self.assertEqual(json.loads(response.read())["url"], "/preview/index.html")
                conn.request("GET", "/preview/index.html")
                response = conn.getresponse()
                self.assertEqual(response.status, 200)
                response.read()
                conn.request("GET", "/preview/../../content_manager.py")
                self.assertEqual(conn.getresponse().status, 404)
                conn.close()
            finally:
                server.shutdown()
                server.server_close()
                thread.join()


if __name__ == "__main__":
    unittest.main()
