# MCH SCP Map — Agent Guide

3D Isometric hospital map viewer & Map Builder 2.0 for รพ.ศูนย์การแพทย์ มฟล. (MCH).
Vanilla HTML/CSS/ES Modules + Python 3 stdlib HTTP server (zero build step, zero external dependencies).

- ตอบผู้ใช้เป็นภาษาไทย (ใช้ศัพท์เทคนิคภาษาอังกฤษได้ตามความเหมาะสม)

## Run & Verify

```powershell
python run.py
```

- Viewer: `http://127.0.0.1:8085/index.html`
- Map Builder 2.0: `http://127.0.0.1:8085/builder.html`
- Server sets `Cache-Control: no-store` on all responses.
- After editing `map.json`, validate JSON syntax and required top-level keys (`buildings`, `floors`, `rooms`, `nodes`, `edges`, `mapping`).
- After editing `js/iso.js`, verify both `index.html` and the live 3D preview pane in `builder.html`.

## Architecture & Entrypoints

- `run.py` — Serves static files on `127.0.0.1:8085` and handles `POST /api/save-map` (validates `floors` and `rooms`, backs up previous `map.json` to `backup_old/map.json.latest_bak`, writes UTF-8 JSON).
- `index.html` — 3D Isometric viewer (floor selector, room search, light/dark theme, traffic animation, enhanced campus style, hover/click info card). Initializes on floor `flr_campus`.
- `builder.html` + `js/builder.js` + `css/app.css` — 2D SVG map editor with Google Maps satellite overlay (`img/mch_satellite.png`, aligned via `DEFAULT_MCH_OVERLAY`) and split-screen live 3D preview.
- `js/iso.js` — Shared Canvas 2D Isometric renderer (`IsoMap`, `PAL_LIGHT`, `PAL_DARK`, `centroid`, `bbox`) used by both viewer and builder preview.
- `js/common.js` — Client-side API shim (`api()`) and Dijkstra route tester (`localRouteTest()`). Saves via `POST /api/save-map` and falls back to `localStorage` (`mch_map_draft`) if the backend is unavailable.
- `map.json` — Single source of truth for map data (`buildings`, `floors`, `rooms`, `nodes`, `edges`, `mapping`).

## Conventions & Gotchas

- **Active files only**: Treat `backup_old/`, `map.json.bak`, `map_editedA1-1.json`, and `js/iso.js.bak` as archived backups—edit only the live files (`map.json`, `js/iso.js`, `js/builder.js`, `js/common.js`, `index.html`, `builder.html`, `css/app.css`, `run.py`).
- **Safe `map.json` edits**: Back up `map.json` to `backup_old/` before bulk programmatic changes, write with UTF-8 (`ensure_ascii=False`), and keep `flr_campus` present (hardcoded as the default floor in `index.html`).
- **No build/bundler**: Keep `js/*.js` standard browser ES modules with relative `.js` imports.
- **Image-to-floormap tasks**: When converting floorplan images into map data, read `../.agents/image-to-floormap-pipeline.md`.
