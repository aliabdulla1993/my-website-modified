# Publishing projects and articles

## Start

From the repository root in PowerShell:

```powershell
python content_manager.py
```

The manager opens at `http://127.0.0.1:8765`. It listens only on this computer. Stop it with Ctrl+C. If the port is occupied, use `python content_manager.py --port 8766`. Do not expose or proxy the manager to a network.

## Add a project

1. Select **New project** and enter a title, category and short summary. These are required to publish.
2. Describe the engineering problem, automation approach, workflow and technologies. Put workflow steps, requirements and limitations on separate lines; separate technologies with commas. Clearly identify prototypes and unverified results.
3. Optionally add a project image, screenshots, an MP4 demonstration, a video thumbnail, a Python script, documents and HTTPS links. Project images and screenshots are PNG, JPEG or WebP. Documents can be PDF, TXT or Markdown. Each upload is limited to 50 MB; a single request is limited to 75 MB including encoding.
4. Choose **Save draft** or **Save & preview**. Preview is local and is not public. Save & preview saves the current form as a draft first.
5. Select **Publish** when ready. The static website is regenerated under `docs`; deploying those files is a separate step.

The homepage and Tools directory use the same published project data. The site uses your video or image if available; otherwise it displays a clearly labelled conceptual workflow, not an actual project result. Downloaded Python files are never executed by the manager. Provide captions or a transcript for videos where needed.

For the optional interactive conceptual visuals, select a visual type and enter **illustrative data only** in the JSON field. For example:

```json
{"elements":[{"name":"Sample beam","parameters":[{"name":"Mark","value":""}]}]}
```

That example is for BIM inspection. For a quantity summary use, for example:

```json
{"rows":[{"grade":"Sample","volume":12}],"summary":[{"grade":"Sample","volume":12}]}
```

These are simulated illustrations, not engineering results or live calculations. If you provide quantity samples, check the supplied summary matches the supplied rows.

## Add an article

1. Select **New article**, enter a title, category, summary and article body.
2. The body accepts Markdown headings, paragraphs, `**bold**`, `*emphasis*`, lists, HTTPS links, images and fenced code. Raw HTML is displayed as text.
3. Optionally upload a featured image and article images. Save the draft first. The uploaded image list then shows its Markdown reference, for example `![Description](media:diagram.png)`. Use the actual displayed filename; replace `Description` with useful alternative text.
4. Preview and publish as above. Publication dates are optional; add a real date when known.

## Edit, unpublish and delete

Choose an item from **Drafts** or **Published**. Saving changes as a draft does not change the published version. **Publish** replaces the published snapshot. **Unpublish** removes the item and its managed public files from the next generated site while keeping a draft. **Delete** removes the item and its managed public files after confirmation. Files not managed by the publisher are not intentionally removed.

Uploads can be removed using the checkboxes beside existing files. Replacing a project thumbnail, video, script or article featured image removes the previous version from the new snapshot. The public website can still be cached by a browser, host or search engine after deployment; unpublishing is not a guarantee of deletion from third-party caches.

## Deployment

The generated `docs` directory contains the static website, its generated catalog, published uploads and a manifest used for safe cleanup. Do not manually edit the manifest. The build refuses to overwrite an unmanaged nonempty output directory or conflicting unmanaged files.

1. Inspect the site locally:

   ```powershell
   python -m http.server 5500 --bind 127.0.0.1 --directory docs
   ```

2. Open `http://127.0.0.1:5500` and check projects, article links, downloads and mobile layouts.
3. In GitHub Pages settings, choose the intended branch and its `/docs` folder.
4. Review the changes, then publish the generated site through Git. For example, from the repository root:

   ```powershell
   git status --short
   git add -- docs
   git commit -m "Update website content"
   git push
   ```

   The manager never runs these commands. Wait for the Pages deployment and verify the live site. Commit the manager and source changes separately if they have not yet been added to the repository.

The old root-level catalog and scripts are retained for development but are not copied into `docs`. This repository is public: existing tracked files and their Git history remain accessible on GitHub even if excluded from the deployed site. A previously published file may also remain in Git history after unpublishing. Do not upload secrets or material you cannot publish.

## Backup and recovery

Private drafts, original files and published snapshots are under `%USERPROFILE%\.code-and-concrete` in a folder derived from the repository path. Back up that folder securely outside the public repository. If the repository is moved or cloned elsewhere, its derived folder changes; restore the corresponding private data before rebuilding. Without that data, a rebuild generates an empty catalog. The local store is not encrypted.

The manager validates upload types, size and external URLs, and renders a restricted Markdown subset. It is a single-user local tool, not an authentication system. Other software running as your user may be able to access local files or the running manager. Keep your operating system and browser secure.

## Engineering calculations

The existing backend and scripts are unchanged. Calculator interfaces remain hidden pending independent validation; do not publish unverified engineering design checks. See [README.md](README.md) for test commands.
