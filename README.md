# Code & Concrete

Where Engineering Meets Code.

A reference hub for structural engineering, practical tools, technical writing, and applied AI, created by Ali Al-Abdullah.

The site is built with HTML, CSS, and vanilla JavaScript. Automation projects, blog posts, and course outlines come from a shared content catalog. A separate FastAPI service contains an example Python-backed beam calculation.

> **Engineering disclaimer:** Calculators and scripts are for preliminary and educational use only. They are not a substitute for independent engineering checks or design sign-off.

## Run the website locally

From the repository root, start a static server with Python:

```powershell
python -m http.server 5500
```

Open [http://127.0.0.1:5500](http://127.0.0.1:5500). The public website does not require the Python API. The existing calculator interfaces are hidden pending independent verification.

## Run the Python API

In another terminal, from the repository root:

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
.\.venv\Scripts\python.exe -m uvicorn backend.main:app --reload --host 127.0.0.1 --port 8000
```

Visit [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs) for the API documentation, or [http://127.0.0.1:8000/health](http://127.0.0.1:8000/health) for its health check. The local CORS allowlist permits the website on port 5500.

## Content and project layout

- [index.html](index.html), [about.html](about.html), [blogs.html](blogs.html), [tools.html](tools.html), and [courses.html](courses.html): website pages.
- [assets/js/catalog-data.js](assets/js/catalog-data.js): the shared automation project catalog, blog posts, course outlines, and tool entries.
- [assets/js/projects.js](assets/js/projects.js): homepage project showcase and category filters.
- [assets/css/styles.css](assets/css/styles.css): the stylesheet used by the pages.
- [assets/js/hero-bridge.js](assets/js/hero-bridge.js): retained conceptual 3D model code, not currently loaded by the homepage.
- [backend/](backend/): FastAPI service, calculation module, and tests.
- [scripts/](scripts/): downloadable engineering script examples.
- [HOW-TO-UPDATE.md](HOW-TO-UPDATE.md): instructions for adding articles, courses, videos, and Python tools.

The older Visualisations and Scripts & AI URLs redirect to Tools. See [HOW-TO-UPDATE.md](HOW-TO-UPDATE.md) for a project entry example and supported media.

The deployed CSS is the current styling source of truth. The older SCSS files do not reproduce the current stylesheet and should not be compiled over it.

## Checks

Run the Python calculation tests from the repository root:

```powershell
python -m unittest discover -s backend\tests -v
```

If Node.js is installed, check the JavaScript syntax and run the showcase tests:

```powershell
node --check assets\js\catalog-data.js
node --check assets\js\hub.js
node --check assets\js\projects.js
node --test tests\project-showcase.test.js
node --check assets\js\main.js
node --check assets\js\hero-bridge.js
```

## Deployment

The frontend can be served by a static host. If a Python-backed calculator is made public after independent verification, it additionally requires a separately deployed HTTPS API: configure `window.ENGINEERING_API_BASE` before `hub.js` loads and add the website's exact origin to the CORS allowlist in [backend/main.py](backend/main.py). The default API address and CORS settings are for local development only. See [HOW-TO-UPDATE.md](HOW-TO-UPDATE.md) for details.

Before publishing, review the article and course content, contact information, and engineering disclaimers. The homepage models are conceptual illustrations, not engineering design models.
