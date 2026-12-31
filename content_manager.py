"""Local-only authoring and static-site publishing for Code & Concrete."""

import base64
import binascii
import datetime
import hashlib
import html
import json
import math
import mimetypes
import os
import re
import secrets
import shutil
import tempfile
import threading
import unicodedata
import uuid
import webbrowser
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit


ROOT = Path(__file__).resolve().parent
PRIVATE_ROOT = Path.home() / ".code-and-concrete" / hashlib.sha256(str(ROOT).encode()).hexdigest()[:12]
OUTPUT = ROOT / "docs"
MAX_UPLOAD = 50 * 1024 * 1024
MAX_REQUEST = 75 * 1024 * 1024
ID_PATTERN = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
ASSET_PATTERN = re.compile(r"^[a-f0-9]{32}-[a-z0-9][a-z0-9._-]*$")
PAGES = ("index.html", "about.html", "blogs.html", "tools.html", "courses.html", "scripts-ai.html", "visualisations.html")
ASSETS = (
    "assets/css/styles.css",
    "assets/img/engineering-structure.svg",
    "assets/img/favicon.svg",
    "assets/img/favicon.png",
    "assets/img/me.png",
    "assets/img/me.webp",
    "assets/img/structure-signal-hero.svg",
    "assets/js/hub.js",
    "assets/js/projects.js",
    "assets/js/main.js",
    "assets/js/hero-bridge.js",
    "assets/js/scrollreveal.min.js",
)
SINGLE_ROLES = {"thumbnail", "video", "video_thumbnail", "script", "featured_image"}
IMAGE_ROLES = {"thumbnail", "video_thumbnail", "screenshot", "featured_image", "article_image"}
ROLES = IMAGE_ROLES | {"video", "script", "attachment"}
TEXT_FIELDS = {
    "title", "summary", "description", "category", "status", "date", "problem",
    "approach", "workflow", "requirements", "installation", "usage", "limitations",
    "documentation", "githubUrl", "documentationUrl", "videoUrl", "technologies", "body", "visualType", "visualData",
}


class ValidationError(ValueError):
    pass


def atomic_write(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary = None
    try:
        with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as handle:
            temporary = Path(handle.name)
            handle.write(data)
            handle.flush()
            os.fsync(handle.fileno())
        os.replace(temporary, path)
    except OSError:
        if temporary is not None:
            temporary.unlink(missing_ok=True)
        raise


def checked_id(value):
    if not isinstance(value, str) or not ID_PATTERN.fullmatch(value) or len(value) > 80:
        raise ValidationError("Invalid content identifier.")
    return value


def checked_kind(kind):
    if kind not in ("projects", "articles"):
        raise ValidationError("Invalid content type.")
    return kind


def checked_url(value):
    if not value:
        return ""
    if re.search(r"[\s\\\x00-\x1f\x7f]", value):
        raise ValidationError("External links cannot contain whitespace or backslashes.")
    try:
        parsed = urlsplit(value)
        parsed.port
    except ValueError as error:
        raise ValidationError("Invalid external link.") from error
    if parsed.scheme != "https" or not parsed.hostname or parsed.username or parsed.password:
        raise ValidationError("External links must be valid HTTPS URLs without credentials.")
    return value


def slugify(title):
    text = unicodedata.normalize("NFKD", title).encode("ascii", "ignore").decode().lower()
    return re.sub(r"-+", "-", re.sub(r"[^a-z0-9]+", "-", text)).strip("-")[:60].strip("-") or "content"


def safe_filename(name):
    if not isinstance(name, str) or "/" in name or "\\" in name or name in (".", ".."):
        raise ValidationError("Upload filenames cannot contain paths.")
    name = unicodedata.normalize("NFKD", name).encode("ascii", "ignore").decode().lower()
    name = re.sub(r"[^a-z0-9._-]+", "-", name).strip(".-")
    if not name or len(name) > 120:
        raise ValidationError("Invalid upload filename.")
    return name


def validate_upload(upload):
    if not isinstance(upload, dict) or upload.get("role") not in ROLES:
        raise ValidationError("Invalid upload role.")
    role = upload["role"]
    name = safe_filename(upload.get("name"))
    ext = Path(name).suffix.lower()
    encoded = upload.get("data")
    if not isinstance(encoded, str) or len(encoded) > (MAX_UPLOAD * 4 // 3 + 8):
        raise ValidationError("Upload exceeds the 50 MB limit.")
    try:
        data = base64.b64decode(encoded, validate=True)
    except (ValueError, binascii.Error) as error:
        raise ValidationError("Invalid upload encoding.") from error
    if not data or len(data) > MAX_UPLOAD:
        raise ValidationError("Uploads must be nonempty and no larger than 50 MB.")
    if role in IMAGE_ROLES:
        valid = ((ext == ".png" and data.startswith(b"\x89PNG\r\n\x1a\n"))
                 or (ext in (".jpg", ".jpeg") and data.startswith(b"\xff\xd8\xff"))
                 or (ext == ".webp" and data.startswith(b"RIFF") and data[8:12] == b"WEBP"))
    elif role == "video":
        valid = ext == ".mp4" and len(data) >= 12 and data[4:8] == b"ftyp"
    elif role == "script":
        valid = ext == ".py" and b"\x00" not in data
    else:
        valid = ((ext == ".pdf" and data.startswith(b"%PDF-"))
                 or (ext in (".txt", ".md") and b"\x00" not in data))
    if not valid:
        raise ValidationError(f"Unsupported or invalid {role} file: {name}.")
    if ext in (".py", ".txt", ".md"):
        try:
            data.decode("utf-8")
        except UnicodeDecodeError as error:
            raise ValidationError(f"{name} must be UTF-8 text.") from error
    return role, name, data


def inline_markdown(text, media):
    pattern = re.compile(r"(!?\[[^]\n]+\]\([^\s)]+\)|`[^`\n]+`|\*\*[^*\n]+\*\*|\*[^*\n]+\*)")
    parts = []
    last = 0
    for match in pattern.finditer(text):
        parts.append(html.escape(text[last:match.start()]))
        token = match.group()
        if token.startswith("`"):
            parts.append("<code>" + html.escape(token[1:-1]) + "</code>")
        elif token.startswith("**"):
            parts.append("<strong>" + html.escape(token[2:-2]) + "</strong>")
        elif token.startswith("*"):
            parts.append("<em>" + html.escape(token[1:-1]) + "</em>")
        else:
            image = token.startswith("!")
            label, url = re.match(r"!?\[([^]]+)\]\(([^)]+)\)", token).groups()
            if url.startswith("media:"):
                target = media.get(url[6:], "")
            else:
                try:
                    target = checked_url(url)
                except ValidationError:
                    target = ""
            if not target:
                parts.append(html.escape(token))
            elif image:
                parts.append(f'<img src="{html.escape(target, quote=True)}" alt="{html.escape(label, quote=True)}" loading="lazy">')
            else:
                parts.append(f'<a href="{html.escape(target, quote=True)}" target="_blank" rel="noopener noreferrer">{html.escape(label)}</a>')
        last = match.end()
    parts.append(html.escape(text[last:]))
    return "".join(parts)


def render_markdown(text, media):
    output = []
    paragraph = []
    current_list = None
    code = None

    def flush_paragraph():
        if paragraph:
            output.append("<p>" + inline_markdown(" ".join(paragraph), media) + "</p>")
            paragraph.clear()

    def close_list():
        nonlocal current_list
        if current_list:
            output.append(f"</{current_list}>")
            current_list = None

    for line in text.splitlines():
        if line.strip().startswith("```"):
            flush_paragraph()
            close_list()
            if code is None:
                code = []
            else:
                output.append("<pre><code>" + html.escape("\n".join(code)) + "</code></pre>")
                code = None
            continue
        if code is not None:
            code.append(line)
            continue
        heading = re.match(r"^(#{1,4})\s+(.+)$", line)
        item = re.match(r"^\s*(?:([-*])\s+|(\d+)\.\s+)(.+)$", line)
        if heading:
            flush_paragraph()
            close_list()
            level = min(len(heading.group(1)) + 2, 6)
            output.append(f"<h{level}>" + inline_markdown(heading.group(2), media) + f"</h{level}>")
        elif item:
            flush_paragraph()
            kind = "ul" if item.group(1) else "ol"
            if current_list != kind:
                close_list()
                output.append(f"<{kind}>")
                current_list = kind
            output.append("<li>" + inline_markdown(item.group(3), media) + "</li>")
        elif not line.strip():
            flush_paragraph()
            close_list()
        else:
            close_list()
            paragraph.append(line.strip())
    flush_paragraph()
    close_list()
    if code is not None:
        output.append("<pre><code>" + html.escape("\n".join(code)) + "</code></pre>")
    return "\n".join(output)


def parse_visual(visual_type, data):
    if not visual_type:
        if data:
            raise ValidationError("Select a conceptual visual type or remove its sample data.")
        return None
    if visual_type not in ("bim-audit", "quantity-summary"):
        raise ValidationError("Invalid conceptual visual type.")
    try:
        visual = json.loads(data)
    except ValueError as error:
        raise ValidationError("Conceptual visual data must be valid JSON.") from error
    if not isinstance(visual, dict):
        raise ValidationError("Conceptual visual data must be a JSON object.")
    if visual_type == "bim-audit":
        elements = visual.get("elements")
        if not isinstance(elements, list) or not 1 <= len(elements) <= 4:
            raise ValidationError("BIM sample data needs one to four elements.")
        for element in elements:
            if not isinstance(element, dict) or not isinstance(element.get("name"), str) or not isinstance(element.get("parameters"), list):
                raise ValidationError("Each BIM element needs a name and a list of parameters.")
            if any(not isinstance(parameter, dict) or not isinstance(parameter.get("name"), str)
                   or not isinstance(parameter.get("value", ""), str) for parameter in element["parameters"]):
                raise ValidationError("Each BIM parameter needs a name and a text value.")
        return {"type": visual_type, "elements": elements}
    for key in ("rows", "summary"):
        rows = visual.get(key)
        if not isinstance(rows, list) or not 1 <= len(rows) <= 100:
            raise ValidationError(f"Quantity sample data needs one to 100 {key}.")
        if any(not isinstance(row, dict) or not isinstance(row.get("grade"), str)
               or isinstance(row.get("volume"), bool) or not isinstance(row.get("volume"), (int, float))
               or row["volume"] < 0 or row["volume"] > 1e308 or not math.isfinite(row["volume"]) for row in rows):
            raise ValidationError("Each quantity row needs a grade and a non-negative finite volume.")
    return {"type": visual_type, "rows": visual["rows"], "summary": visual["summary"]}


class Publisher:
    def __init__(self, root=ROOT, private=PRIVATE_ROOT, output=OUTPUT):
        self.root = Path(root).resolve()
        self.private = Path(private).resolve()
        self.output = Path(output).resolve()
        if self.private == self.output or self.output in self.private.parents:
            raise ValidationError("Private content cannot be inside the public output.")

    def item_path(self, kind, item_id):
        return self.private / checked_kind(kind) / checked_id(item_id) / "content.json"

    def items(self):
        result = []
        for kind in ("projects", "articles"):
            directory = self.private / kind
            if directory.exists():
                for path in sorted(directory.glob("*/content.json")):
                    item = json.loads(path.read_text(encoding="utf-8"))
                    checked_id(item["id"])
                    if path != self.item_path(kind, item["id"]):
                        raise ValidationError("Content file does not match its identifier.")
                    result.append(item)
        return result

    def get(self, kind, item_id):
        path = self.item_path(kind, item_id)
        if not path.is_file():
            raise ValidationError("Content not found.")
        return json.loads(path.read_text(encoding="utf-8"))

    def save(self, kind, original_id, fields, uploads, action, remove_assets=None):
        checked_kind(kind)
        if action not in ("draft", "publish", "unpublish"):
            raise ValidationError("Invalid action.")
        if not isinstance(fields, dict) or not isinstance(uploads, list):
            raise ValidationError("Invalid content data.")
        clean = {}
        for key in TEXT_FIELDS:
            value = fields.get(key, "")
            if not isinstance(value, str) or len(value) > 200000:
                raise ValidationError(f"Invalid value for {key}.")
            clean[key] = value.strip()
        if not clean["title"]:
            raise ValidationError("Title is required.")
        if action == "publish" and (not clean["summary"] or not clean["category"] or (kind == "articles" and not clean["body"])):
            raise ValidationError("Publishing requires a title, summary and category; articles also require a body.")
        for key in ("githubUrl", "documentationUrl", "videoUrl"):
            clean[key] = checked_url(clean[key])
        parse_visual(clean["visualType"], clean["visualData"])
        if clean["date"] and not re.fullmatch(r"\d{4}-\d{2}-\d{2}", clean["date"]):
            raise ValidationError("Date must use YYYY-MM-DD.")
        if clean["date"]:
            try:
                datetime.date.fromisoformat(clean["date"])
            except ValueError as error:
                raise ValidationError("Date must be a real calendar date.") from error
        if original_id:
            item = self.get(kind, original_id)
            item_id = checked_id(original_id)
            previous = item.get("draft") or item.get("published") or {}
        else:
            base = slugify(clean["title"])
            item_id = base
            counter = 2
            while self.item_path(kind, item_id).exists():
                item_id = f"{base}-{counter}"
                counter += 1
            item = {"id": item_id, "kind": kind, "draft": None, "published": None}
            previous = {}
        assets = list(previous.get("assets", []))
        if remove_assets is not None:
            if not isinstance(remove_assets, list) or not all(isinstance(value, str) for value in remove_assets):
                raise ValidationError("Invalid asset removal list.")
            if any(value not in {asset["stored"] for asset in assets} for value in remove_assets):
                raise ValidationError("Cannot remove an unknown asset.")
            assets = [asset for asset in assets if asset["stored"] not in remove_assets]
        validated = [validate_upload(upload) for upload in uploads]
        allowed_roles = ({"thumbnail", "video_thumbnail", "screenshot", "video", "script", "attachment"}
                         if kind == "projects" else {"featured_image", "article_image"})
        if any(role not in allowed_roles for role, _, _ in validated):
            raise ValidationError("This file type is not available for this content type.")
        for role, name, data in validated:
            if role in SINGLE_ROLES:
                assets = [asset for asset in assets if asset["role"] != role]
            elif any(asset["name"] == name for asset in assets):
                raise ValidationError(f"An upload named {name} already exists in this content.")
            stored = f"{uuid.uuid4().hex}-{name}"
            atomic_write(self.item_path(kind, item_id).parent / "files" / stored, data)
            assets.append({"role": role, "name": name, "stored": stored})
        clean["assets"] = assets
        if action == "publish":
            item["published"], item["draft"] = clean, None
        elif action == "unpublish":
            item["published"], item["draft"] = None, clean
        else:
            item["draft"] = clean
        path = self.item_path(kind, item_id)
        old = path.read_bytes() if path.exists() else None
        atomic_write(path, json.dumps(item, ensure_ascii=False, indent=2).encode("utf-8"))
        if action in ("publish", "unpublish"):
            try:
                self.build()
            except (OSError, ValueError, json.JSONDecodeError):
                if old is None:
                    path.unlink(missing_ok=True)
                else:
                    atomic_write(path, old)
                raise
        return item

    def delete(self, kind, item_id):
        item = self.get(kind, item_id)
        path = self.item_path(kind, item_id)
        old = path.read_bytes()
        path.unlink()
        try:
            if item.get("published"):
                self.build()
        except (OSError, ValueError, json.JSONDecodeError):
            atomic_write(path, old)
            raise
        files = path.parent / "files"
        if files.exists():
            for entry in files.iterdir():
                if entry.is_file() and ASSET_PATTERN.fullmatch(entry.name):
                    entry.unlink()
            if not any(files.iterdir()):
                files.rmdir()
        if not any(path.parent.iterdir()):
            path.parent.rmdir()

    def catalog(self, items, target):
        projects, blogs = [], []
        for item in items:
            content = item.get("published")
            if not content:
                continue
            kind, item_id = checked_kind(item["kind"]), checked_id(item["id"])
            media = {}
            roles = {}
            for asset in content.get("assets", []):
                stored = asset["stored"]
                if not ASSET_PATTERN.fullmatch(stored) or asset["role"] not in ROLES:
                    raise ValidationError("Invalid stored asset.")
                source = self.item_path(kind, item_id).parent / "files" / stored
                if not source.is_file():
                    raise ValidationError(f"Missing uploaded file: {asset['name']}.")
                relative = f"assets/published/{kind}/{item_id}/{stored}"
                destination = target / relative
                destination.parent.mkdir(parents=True, exist_ok=True)
                shutil.copyfile(source, destination)
                roles.setdefault(asset["role"], []).append(relative)
                media[asset["name"]] = relative
            first = lambda role: next(iter(roles.get(role, [])), "")
            if kind == "projects":
                image = first("thumbnail")
                video = first("video") or content["videoUrl"]
                screenshots = ([{"src": image, "alt": content["title"] + " project image"}] if image and first("video_thumbnail") else [])
                screenshots += [{"src": value, "alt": content["title"] + " screenshot"} for value in roles.get("screenshot", [])]
                projects.append({
                    "id": item_id, "title": content["title"], "summary": content["summary"],
                    "description": content["description"], "category": content["category"],
                    "status": content["status"], "date": content["date"], "problem": content["problem"],
                    "approach": content["approach"], "technologies": [s.strip() for s in content["technologies"].split(",") if s.strip()],
                    "workflow": [{"label": line.strip()} for line in content["workflow"].splitlines() if line.strip()],
                    "requirements": [line.strip() for line in content["requirements"].splitlines() if line.strip()],
                    "limitations": [line.strip() for line in content["limitations"].splitlines() if line.strip()],
                    "installation": content["installation"], "usage": content["usage"], "documentation": content["documentation"],
                    "thumbnail": first("video_thumbnail") or image, "screenshots": screenshots, "videoUrl": video,
                    "downloadUrl": first("script"), "downloads": roles.get("attachment", []),
                    "githubUrl": content["githubUrl"], "documentationUrl": content["documentationUrl"],
                    "visual": parse_visual(content.get("visualType", ""), content.get("visualData", "")),
                })
            else:
                blogs.append({
                    "id": item_id, "title": content["title"], "summary": content["summary"],
                    "category": content["category"], "date": content["date"], "image": first("featured_image"),
                    "bodyHtml": render_markdown(content["body"], media), "bodyText": content["body"],
                    "readTime": f"{max(1, (len(content['body'].split()) + 199) // 200)} min read",
                })
        return {"projects": projects, "blogs": blogs, "tools": [], "courses": [], "customTests": [], "visualisations": []}

    def build(self, preview=None, destination=None):
        target = Path(destination or self.output).resolve()
        if self.private == target or target in self.private.parents:
            raise ValidationError("Cannot publish into private content.")
        items = self.items()
        if preview:
            kind, item_id = preview
            item = next((entry for entry in items if entry["kind"] == kind and entry["id"] == item_id), None)
            if not item or not (item.get("draft") or item.get("published")):
                raise ValidationError("Nothing to preview.")
            item["published"] = item.get("draft") or item["published"]
        with tempfile.TemporaryDirectory(prefix="code-concrete-build-") as directory:
            stage = Path(directory)
            catalog = self.catalog(items, stage)
            data = ("window.SITE_DATA = " + json.dumps(catalog, ensure_ascii=True) + ";\n").encode()
            version = hashlib.sha256(data).hexdigest()[:16]
            for relative in PAGES + ASSETS:
                source = self.root / relative
                output = stage / relative
                output.parent.mkdir(parents=True, exist_ok=True)
                if relative in PAGES:
                    page = source.read_text(encoding="utf-8")
                    page = re.sub(r"""assets/js/catalog-data\.js(?:\?[^"']*)?""", f"assets/js/catalog-data.js?v={version}", page)
                    output.write_text(page, encoding="utf-8")
                else:
                    shutil.copyfile(source, output)
            catalog_path = stage / "assets/js/catalog-data.js"
            catalog_path.parent.mkdir(parents=True, exist_ok=True)
            catalog_path.write_bytes(data)
            files = sorted(path.relative_to(stage).as_posix() for path in stage.rglob("*") if path.is_file())
            manifest = target / ".publisher-manifest.json"
            if target.exists() and not manifest.exists() and any(target.iterdir()):
                raise ValidationError(f"Refusing to overwrite unmanaged output: {target}")
            if manifest.is_symlink():
                raise ValidationError("Publication manifest cannot be a symbolic link.")
            old_files = json.loads(manifest.read_text(encoding="utf-8")) if manifest.exists() else []
            if not isinstance(old_files, list):
                raise ValidationError("Invalid publication manifest.")
            allowed = set(PAGES + ASSETS + ("assets/js/catalog-data.js",))
            for name in old_files:
                if not isinstance(name, str) or not (
                    name in allowed or re.fullmatch(
                        r"assets/published/(projects|articles)/[a-z0-9]+(?:-[a-z0-9]+)*/[a-f0-9]{32}-[a-z0-9][a-z0-9._-]*",
                        name,
                    )
                ):
                    raise ValidationError("Invalid publication manifest.")
            for name in set(old_files + files):
                path = target / name
                if not path.resolve().is_relative_to(target) or any(
                    part.is_symlink() for part in (path, *path.parents) if part != target and target in part.parents
                ):
                    raise ValidationError("Publication paths cannot contain symbolic links.")
                if name in files and name not in old_files and path.exists():
                    raise ValidationError(f"Refusing to overwrite unmanaged file: {name}")
            new_data = {name: (stage / name).read_bytes() for name in files}
            changed = set(old_files + files)
            backups = {name: (target / name).read_bytes() if (target / name).is_file() else None for name in changed}
            writes = [name for name in files if backups[name] != new_data[name]]
            removals = [name for name in set(old_files) - set(files) if backups[name] is not None]
            old_manifest = manifest.read_bytes() if manifest.exists() else None
            new_manifest = json.dumps(files, indent=2).encode()
            applied = []
            try:
                for name in writes:
                    atomic_write(target / name, new_data[name])
                    applied.append(name)
                for name in removals:
                    (target / name).unlink(missing_ok=True)
                    applied.append(name)
                if old_manifest != new_manifest:
                    atomic_write(manifest, new_manifest)
            except OSError as error:
                failures = []
                for name in reversed(applied):
                    try:
                        if backups[name] is None:
                            (target / name).unlink(missing_ok=True)
                        else:
                            atomic_write(target / name, backups[name])
                    except OSError as restore_error:
                        failures.append(f"{name}: {restore_error}")
                if failures:
                    raise OSError(f"Publication failed ({error}); rollback incomplete: {'; '.join(failures)}") from error
                raise
        return catalog


class ManagerServer(ThreadingHTTPServer):
    daemon_threads = True

    def __init__(self, address, publisher, preview_dir):
        super().__init__(address, ManagerHandler)
        self.publisher = publisher
        self.preview_dir = Path(preview_dir)
        self.token = secrets.token_urlsafe(32)
        self.lock = threading.RLock()


class ManagerHandler(BaseHTTPRequestHandler):
    def valid_host(self):
        return self.headers.get("Host") == f"127.0.0.1:{self.server.server_port}"

    def send_bytes(self, status, data, content_type, extra=None):
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Cross-Origin-Resource-Policy", "same-origin")
        self.send_header("Referrer-Policy", "no-referrer")
        if extra:
            for key, value in extra.items():
                self.send_header(key, value)
        self.end_headers()
        self.wfile.write(data)

    def send_json(self, status, data):
        self.send_bytes(status, json.dumps(data, ensure_ascii=False).encode("utf-8"), "application/json; charset=utf-8")

    def do_GET(self):
        if not self.valid_host() or self.headers.get("Sec-Fetch-Site") not in (None, "same-origin", "none"):
            return self.send_json(HTTPStatus.FORBIDDEN, {"error": "Invalid host or request context."})
        path = urlsplit(self.path).path
        if path == "/api/session":
            return self.send_json(HTTPStatus.OK, {"token": self.server.token})
        if path == "/api/items":
            with self.server.lock:
                try:
                    return self.send_json(HTTPStatus.OK, {"items": self.server.publisher.items()})
                except (OSError, ValueError, KeyError) as error:
                    return self.send_json(HTTPStatus.INTERNAL_SERVER_ERROR, {"error": str(error)})
        if path in ("/", "/manager.js", "/manager.css"):
            name = {"/": "manager.html", "/manager.js": "manager.js", "/manager.css": "manager.css"}[path]
            mime = {"manager.html": "text/html", "manager.js": "application/javascript", "manager.css": "text/css"}[name]
            data = (ROOT / "manager" / name).read_bytes()
            return self.send_bytes(HTTPStatus.OK, data, mime + "; charset=utf-8", {
                "Content-Security-Policy": "default-src 'self'; base-uri 'none'; frame-ancestors 'none'",
            })
        if path.startswith("/preview/"):
            name = unquote(path[len("/preview/"):]) or "index.html"
            with self.server.lock:
                try:
                    manifest = json.loads((self.server.preview_dir / ".publisher-manifest.json").read_text(encoding="utf-8"))
                    candidate = (self.server.preview_dir / name).resolve()
                    if name not in manifest or not candidate.is_relative_to(self.server.preview_dir.resolve()) or not candidate.is_file():
                        return self.send_json(HTTPStatus.NOT_FOUND, {"error": "Preview file not found."})
                    content_type = mimetypes.guess_type(candidate.name)[0] or "application/octet-stream"
                    if candidate.suffix.lower() in (".py", ".md", ".txt"):
                        content_type = "text/plain; charset=utf-8"
                    return self.send_bytes(HTTPStatus.OK, candidate.read_bytes(), content_type)
                except (OSError, ValueError):
                    return self.send_json(HTTPStatus.NOT_FOUND, {"error": "Preview is not available."})
        return self.send_json(HTTPStatus.NOT_FOUND, {"error": "Not found."})

    def do_POST(self):
        if (not self.valid_host()
                or self.headers.get("Origin") != f"http://127.0.0.1:{self.server.server_port}"
                or not secrets.compare_digest(self.headers.get("X-CSRF-Token", ""), self.server.token)):
            return self.send_json(HTTPStatus.FORBIDDEN, {"error": "Invalid request origin or token."})
        try:
            if self.headers.get_content_type() != "application/json":
                raise ValidationError("Expected JSON.")
            length = int(self.headers.get("Content-Length", "0"))
            if not 0 < length <= MAX_REQUEST:
                raise ValidationError("Request is empty or too large.")
            data = json.loads(self.rfile.read(length))
            if not isinstance(data, dict):
                raise ValidationError("Invalid request.")
            path = urlsplit(self.path).path
            with self.server.lock:
                if path == "/api/save":
                    item = self.server.publisher.save(
                        data.get("kind"), data.get("id"), data.get("fields"), data.get("uploads", []),
                        data.get("action"), data.get("removeAssets", []),
                    )
                    return self.send_json(HTTPStatus.OK, {"item": item})
                if path == "/api/delete":
                    self.server.publisher.delete(data.get("kind"), data.get("id"))
                    return self.send_json(HTTPStatus.OK, {"ok": True})
                if path == "/api/preview":
                    if data.get("kind") or data.get("id"):
                        kind, item_id = checked_kind(data.get("kind")), checked_id(data.get("id"))
                        self.server.publisher.build(preview=(kind, item_id), destination=self.server.preview_dir)
                        page = ("index.html#project-" if kind == "projects" else "blogs.html#post-") + item_id
                    else:
                        self.server.publisher.build(destination=self.server.preview_dir)
                        page = "index.html"
                    return self.send_json(HTTPStatus.OK, {"url": "/preview/" + page})
                return self.send_json(HTTPStatus.NOT_FOUND, {"error": "Not found."})
        except (ValidationError, ValueError, KeyError, TypeError) as error:
            return self.send_json(HTTPStatus.BAD_REQUEST, {"error": str(error)})
        except OSError as error:
            return self.send_json(HTTPStatus.INTERNAL_SERVER_ERROR, {"error": f"File operation failed: {error}"})


def main():
    import argparse

    parser = argparse.ArgumentParser(description="Run the local Code & Concrete content manager.")
    parser.add_argument("--build", action="store_true", help="Build the public site without starting the manager.")
    parser.add_argument("--port", type=int, default=8765, help="Local manager port (default: 8765).")
    parser.add_argument("--no-browser", action="store_true", help="Do not open a browser automatically.")
    args = parser.parse_args()
    publisher = Publisher()
    if args.build:
        catalog = publisher.build()
        print(f"Built {len(catalog['projects'])} projects and {len(catalog['blogs'])} articles in {publisher.output}")
        return
    with tempfile.TemporaryDirectory(prefix="code-concrete-preview-") as preview:
        server = ManagerServer(("127.0.0.1", args.port), publisher, preview)
        url = f"http://127.0.0.1:{server.server_port}/"
        print(f"Local content manager: {url}\nPress Ctrl+C to stop.")
        if not args.no_browser:
            webbrowser.open(url)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            print("\nManager stopped.")
        finally:
            server.server_close()


if __name__ == "__main__":
    main()
