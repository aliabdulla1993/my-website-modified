# Updating blog posts

Edit the `blogs` array in `assets/js/catalog-data.js`. Add one object per article with a unique, lowercase `id`, then fill in its title, category, ISO date, read time, summary, and full content as sections:

```js
{
   id: "your-article-slug",
   title: "Your article title",
   category: "Structural Engineering",
   date: "2026-12-14",
   readTime: "5 min read",
   summary: "A short preview shown on the homepage and article card.",
   tags: ["Optional", "Search terms"],
   sections: [
      {
         heading: "First section",
         body: "Write the full text for this part of the article."
      },
      {
         heading: "Next section",
         body: "Add as many sections as your article needs."
      }
   ]
}
```

The homepage automatically features the three newest posts by date. Use `YYYY-MM-DD` dates so posts sort correctly; the optional `tags` array appears with the article and is included in search.

# Adding a course or video

Edit the `courses` array in `assets/js/catalog-data.js`. Add a course object with a unique `id`, title, track, level, summary, and an ordered `modules` list:

```js
{
   id: "your-course-slug",
   title: "Your course title",
   track: "Structural Engineering",
   level: "Beginner",
   summary: "A concise description of what the course covers.",
   modules: [
      "01 · First syllabus module",
      "02 · Second syllabus module"
   ],
   videoUrl: "https://www.youtube.com/watch?v=YOUR_VIDEO_ID"
}
```

Add the object inside the `courses` array, separating it from neighboring objects with a comma. The `track` value creates the catalog filter, and the syllabus is shown when a visitor selects **View syllabus**. Use `modules` for the ordered syllabus items.

The `videoUrl` field is optional and is currently an empty string for each course. Replace it with the video's HTTPS page URL when ready. YouTube watch, short, and embed links and Vimeo links are embedded in the course card; other valid HTTPS video pages are shown as an external link. Use the video's HTTPS page URL rather than pasting iframe HTML. No HTML page changes are needed when you add a course or video.

# Adding Python-backed tools

The starter beam example uses a small FastAPI service on `http://127.0.0.1:8000`. To run it locally, open a terminal at the repository root and install the backend dependencies:

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
.\.venv\Scripts\python.exe -m uvicorn backend.main:app --reload --host 127.0.0.1 --port 8000
```

In a second terminal at the repository root, serve the website over HTTP:

```powershell
python -m http.server 5500
```

Open `http://127.0.0.1:5500/tools.html`. The page calls the Python API when you submit the form; if the API is stopped, the form displays a connection message. The API also provides `/health` and the interactive `/docs` page.

To add another Python tool:

1. Add a focused calculation module under `backend/calculations/`. Keep its function independent of FastAPI, document input/output units and assumptions, and validate physical input ranges.
2. Add request and response models plus a `POST` endpoint in `backend/main.py`. Import the calculation function and return validation/calculation errors as clear HTTP responses.
3. Add a matching `interactive-lab` form and results area to `tools.html`, with unique input/output IDs and labels that include units.
4. Add a submit handler in `assets/js/hub.js` that sends JSON to the endpoint, displays results and units, and handles offline, timeout, validation, and malformed-response cases.
5. Add focused tests in `backend/tests/` and run them from the repository root with `python -m unittest discover -s backend\tests`.

The development CORS allowlist is in `backend/main.py`; the frontend API base defaults to `http://127.0.0.1:8000` in `assets/js/hub.js`. When deploying, set `window.ENGINEERING_API_BASE` before loading `hub.js` and add the deployed website origin to the API's CORS allowlist. Keep the API on HTTPS when the website is served over HTTPS.
