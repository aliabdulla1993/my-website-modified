# Code & Concrete

Where Engineering Meets Code. A platform for structural engineering, automation and applied AI, created by Ali Al-Abdullah.

The public website is static HTML, CSS and JavaScript. A local Python content manager maintains private drafts and generates the publishable site in `docs`. Projects and articles start empty.

> **Engineering disclaimer:** Scripts and examples are not a substitute for independent engineering checks or design sign-off. Existing calculator interfaces remain hidden pending independent verification.

## Start the content manager

In PowerShell, from the repository root:

```powershell
python content_manager.py
```

Open [http://127.0.0.1:8765](http://127.0.0.1:8765) if it does not open automatically. Press Ctrl+C in the terminal to stop it. Python 3.9 or later is required; the manager uses only the standard library. See [HOW-TO-UPDATE.md](HOW-TO-UPDATE.md) for authoring, previewing and publishing.

To rebuild the static site without starting the manager:

```powershell
python content_manager.py --build
```

To inspect the generated public site, not the legacy source catalog:

```powershell
python -m http.server 5500 --bind 127.0.0.1 --directory docs
```

Open [http://127.0.0.1:5500](http://127.0.0.1:5500).

## Publishing and privacy

The manager writes local publication output to `docs`; it does not commit, push or deploy. Configure GitHub Pages to serve the chosen branch's `/docs` folder, and publish the generated changes through your normal Git workflow. Until that configuration and deployment are complete, the live site may still serve the old content.

Drafts, original uploads and publication snapshots are stored outside the repository in a per-repository folder under `%USERPROFILE%\.code-and-concrete`. Back up that folder privately: rebuilding on a different computer without it will produce an empty site. It is local storage, not encrypted storage; protect it with appropriate operating-system permissions. Never commit the private folder.

**This is a public GitHub repository.** The `docs` boundary keeps legacy scripts and drafts out of the generated website, but existing tracked repository files and Git history remain publicly accessible on GitHub. Removing them from the website does not make them private.

## Project layout

- `content_manager.py` and `manager\`: local authoring and static publishing.
- `docs\`: generated public website and its publication manifest; deploy this folder only.
- Root HTML and `assets\`: source templates and frontend code. The old `assets\js\catalog-data.js` is retained for legacy development but is **not** copied to the public build.
- `backend\` and `scripts\`: existing backend, tests and engineering scripts, retained unchanged.
- [HOW-TO-UPDATE.md](HOW-TO-UPDATE.md): authoring, media, backups and deployment instructions.

The deployed `assets\css\styles.css` is the styling source of truth; do not compile the older SCSS over it. The separate FastAPI backend is not required for the static site.

## Checks

```powershell
python -m unittest discover -s tests -p test_content_manager.py -v
python -m unittest discover -s backend\tests -v
node --check manager\manager.js
node --check assets\js\hub.js
node --check assets\js\projects.js
node --test tests\project-showcase.test.js
```
