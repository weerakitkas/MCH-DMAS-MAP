# เอกสารส่งมอบงานและคู่มือระบบ (System & Developer Handoff) — MCH SCP Map

เอกสารฉบับนี้จัดทำขึ้นเพื่อส่งมอบระบบ **MCH SCP Map** (แผนที่โรงพยาบาลศูนย์การแพทย์ มหาวิทยาลัยแม่ฟ้าหลวง แบบ 3D Isometric และเครื่องมือแก้ไขแผนที่ Map Builder 2.0) ครอบคลุมทั้งมุมมอง **ทีมปฏิบัติการ / IT Operations (System Handover & Runbook)** และ **นักพัฒนา / AI Agent (Technical Dev Handoff)**

---

## 1. ภาพรวมระบบและสถาปัตยกรรม (System Overview & Architecture)

**MCH SCP Map** เป็นเว็บแอปพลิเคชันแสดงผลแผนที่อาคารและพื้นที่โรงพยาบาลแบบ 3 มิติ (2.5D/3D Isometric) พร้อมเครื่องมือแก้ไขแผนที่แบบ 2D SVG ที่มีหน้าต่างแสดงผล 3D แบบ Real-time โดยออกแบบให้ทำงานแบบ **Zero build step** และ **Zero external dependencies** (ใช้ Vanilla HTML/CSS/ES Modules ร่วมกับ Python 3 Standard Library HTTP Server)

```mermaid
flowchart LR
    subgraph Client["Browser - Modern ES Modules"]
        Viewer["index.html - 3D Isometric Viewer"]
        Builder["builder.html + js/builder.js - Map Builder 2.0"]
        Iso["js/iso.js - Shared Canvas 2D IsoMap Renderer"]
        Common["js/common.js - API Shim & Dijkstra localRouteTest"]
        CSS["css/app.css - Styles & Layout"]
        LS["localStorage: mch_map_draft"]
    end

    subgraph Server["Local Server - Python 3 stdlib"]
        RunPy["run.py - 127.0.0.1:8085 + POST /api/save-map"]
    end

    subgraph Data["Data & Assets"]
        MapJson["map.json - Single Source of Truth"]
        SatImg["img/mch_satellite.png - Campus Overlay"]
        BackupDir["backup_old/map.json.latest_bak - Auto Backup"]
    end

    Viewer --> Iso
    Viewer --> Common
    Builder --> Iso
    Builder --> Common
    Builder --> CSS
    Builder --> SatImg

    Common -- "GET map.json" --> RunPy
    Common -- "PUT /api/admin/map -> POST /api/save-map" --> RunPy
    Common -. "Fallback on backend error" .-> LS

    RunPy -- "Serve static files (Cache-Control: no-store)" --> Client
    RunPy -- "1. shutil.copy2 before overwrite" --> BackupDir
    RunPy -- "2. Write UTF-8 JSON" --> MapJson
```

### จุดเข้าใช้งานหลัก (Entrypoints)

| ส่วนงาน | URL (Local) | ไฟล์หลัก | หน้าที่ |
| :--- | :--- | :--- | :--- |
| **3D Isometric Viewer** | `http://127.0.0.1:8085/index.html` | `index.html` | หน้าแสดงผลแผนที่ 3 มิติสำหรับผู้ใช้งาน (สลับชั้น, ค้นหาห้อง, ธีมสว่าง/มืด, แอนิเมชันจราจร) |
| **Map Builder 2.0** | `http://127.0.0.1:8085/builder.html` | `builder.html`, `js/builder.js` | เครื่องมือวาด/แก้ไขแผนที่ 2D SVG พร้อม Satellite Overlay และ Live 3D Preview |
| **Static & Save Server** | `http://127.0.0.1:8085` | `run.py` | เสิร์ฟไฟล์ Static (ปิด Cache) และรับคำสั่งบันทึก `map.json` ผ่าน `POST /api/save-map` |

---

## 2. ส่วนส่งมอบงานสำหรับทีม IT / Ops (System Handover & Operations Runbook)

### 2.1 ข้อกำหนดระบบ (System Requirements)
- **Backend / Runtime**: Python 3 (ใช้ Standard Library เท่านั้น ได้แก่ `http.server`, `json`, `os`, `shutil`, `socketserver` — ไม่ต้องติดตั้ง `pip` packages หรือ Node.js/Bundler ใด ๆ)
- **Frontend / Client**: เว็บเบราว์เซอร์สมัยใหม่ที่รองรับ ES Modules และ HTML5 Canvas/SVG (เช่น Chrome, Edge, Firefox รุ่นปัจจุบัน)
- **External Resources**: ตัวระบบทำงานแบบ Offline ได้เกือบสมบูรณ์ ยกเว้นฟอนต์ `IBM Plex Sans Thai` ใน `index.html` และ `builder.html` ที่โหลดจาก Google Fonts (หากไม่มีอินเทอร์เน็ต เบราว์เซอร์จะ fallback ไปใช้ฟอนต์ระบบแทนโดยไม่ทำให้การทำงานหลักหยุดชะงัก) และปุ่มลิงก์เปิด Google Maps ภายนอกใน `builder.html`

### 2.2 วิธีเปิดใช้งานและ Endpoints
1. เปิด Terminal / PowerShell เข้าไปที่โฟลเดอร์โปรเจกต์ `d:\Antigravity Workspace\mch-scp-map`
2. รันคำสั่ง:
   ```powershell
   python run.py
   ```
   *(หมายเหตุ: บนระบบ Linux/macOS ที่แยกคำสั่ง Python 2/3 อาจใช้ `python3 run.py` ตามที่ระบุใน `README.md`)*
3. เมื่อเซิร์ฟเวอร์ทำงาน จะแสดงข้อความ `MCH SCP Map Viewer running at http://localhost:8085` โดย Process จะ bind อยู่บน `127.0.0.1:8085` (ตั้งค่า `allow_reuse_address = True` ผ่าน `ReusableTCPServer`)
4. **Endpoints และ HTTP Headers**:
   - `GET /*` — เสิร์ฟไฟล์ Static จากโฟลเดอร์รากของโปรเจกต์ โดย `Handler.end_headers()` จะบังคับใส่ Header ป้องกัน Cache ในทุก Response:
     - `Cache-Control: no-store, no-cache, must-revalidate, max-age=0`
     - `Pragma: no-cache`
     - `Expires: 0`
   - `POST /api/save-map` — รับ JSON (`{"doc": ...}` หรือ JSON เอกสารแผนที่โดยตรง) ตรวจสอบโครงสร้างเบื้องต้น (`floors` และ `rooms`) แล้วบันทึกทับ `map.json` พร้อมสำรองไฟล์เดิมก่อนเขียนทับ
   - `POST` ไปยัง Path อื่น ๆ จะคืนค่า `404 Not Found`

### 2.3 การใช้งานและบำรุงรักษาแผนที่ผ่าน Map Builder 2.0
เข้าใช้งานที่ `http://127.0.0.1:8085/builder.html` เพื่อจัดการข้อมูลอาคาร ชั้น ห้อง และเส้นทาง:

- **เครื่องมือวาดและแก้ไข (Left Toolbar & Shortcuts)**:
  - `select` (`V`): เลือก/ย้ายห้อง แก้ไขจุดยอด (`data-vertex`) หรือดึงขอบห้องตั้งฉาก (`data-mid`) พร้อมระบบ Snap ที่ความละเอียด `0.5` เมตร
  - `rect` (`R`) / `poly` (`P`): วาดห้องหรืออาคารใหม่แบบสี่เหลี่ยมหรือหลายเหลี่ยม
  - `road_main` (`1`), `road_inner` (`2`), `road_path` (`3`): วาดโครงข่ายถนน/ทางเดิน (`edge.kind` เป็น `road`, `walk`, `path` ตามลำดับ) โดยระบบจะสร้างและเชื่อม Node อัตโนมัติในรัศมี Snap (`4.0m` บน campus, `0.9m` ภายในอาคาร) และลากต่อเนื่องได้จนกว่าจะคลิกขวา / กด `Esc` / `Enter`
  - `node` (`N`): วางจุดนำทางอิสระ
  - `door` (`D`): กำหนดประตู/จุดเชื่อม (`room.door_node_id`) ให้ห้องหรืออาคาร
  - การควบคุมอื่น ๆ: ลบวัตถุ (`Delete` / `Backspace`), จัดกึ่งกลาง (`F`), ทำซ้ำห้อง (`Ctrl/Cmd+D`), ย้อนกลับ (`Ctrl/Cmd+Z` เก็บสูงสุด 25 snapshots), เลื่อนจอ (คลิกกลาง/ขวา, `Shift+คลิกซ้าย`, หรือลากพื้นที่ว่างในโหมด `select`), ซูมด้วย Scroll wheel
- **Satellite Overlay (`img/mch_satellite.png`)**:
  - เปิด/ปิดภาพถ่ายดาวเทียมบนผัง 2D ได้ที่ปุ่ม `#satToggleBtn` (ใช้พิกัดอ้างอิงเริ่มต้นจาก `DEFAULT_MCH_OVERLAY` สำหรับชั้น Campus)
  - สามารถอัปโหลดภาพผังชั้นเฉพาะทาง (`#planFile`) โดยระบบจะย่อขนาดผ่าน Canvas อัตโนมัติ (`maxDim = 1400`, JPEG quality `0.82`) และฝังเป็น Data URL ใน `f.overlay.src`
- **Live 3D Preview**:
  - แสดงผลแบบ Split-screen ด้านขวาของหน้าจอ (`#splitToggleBtn` เปิด/ปิดได้) โดยซิงก์ข้อมูลจาก 2D ทันทีผ่าน `sync3D()` และคลิกเลือกห้องบนจอ 3D เพื่อแก้ไขในฝั่ง 2D ได้
- **การบันทึกข้อมูลและ Fallback (`localStorage`)**:
  - เมื่อกดปุ่มบันทึก (`#saveBtn` หรือ `Ctrl/Cmd+S`) ระบบจะบันทึกร่างลง `localStorage` key `mch_map_draft` ก่อน แล้วส่ง `POST /api/save-map` ไปยัง `run.py`
  - **กรณีบันทึกสำเร็จ**: `run.py` เขียน `map.json` ลงดิสก์และล้าง `mch_map_draft` ออกจาก `localStorage`
  - **กรณี Backend ไม่ตอบสนอง** (เช่น เปิดผ่าน Static Server ที่ไม่มี API หรือปิด `run.py` ไปแล้ว): ข้อมูลจะยังคงอยู่ใน `mch_map_draft` ของเบราว์เซอร์นั้น และเมื่อเปิด `builder.html` ครั้งถัดไป ระบบจะขึ้นหน้าต่างถาม (`confirm`) เพื่อกู้ร่างค้างไว้มาทำงานต่อ หรือผู้ดูแลสามารถกด `#pubBtn` (Export/Publish) เพื่อดาวน์โหลดเป็นไฟล์ `map.json` จากเบราว์เซอร์ได้โดยตรง

### 2.4 ขั้นตอนการ Backup & Restore

- **Auto Backup อัตโนมัติเมื่อบันทึกจาก Map Builder**:
  ทุกครั้งที่ `POST /api/save-map` ทำงานสำเร็จ `run.py` จะสร้างโฟลเดอร์ `backup_old/` (หากยังไม่มี) และคัดลอก `map.json` **ก่อนแก้ไข** ไปเก็บไว้ที่ `backup_old/map.json.latest_bak` ด้วย `shutil.copy2` (เขียนทับไฟล์เดิมเสมอ เก็บเฉพาะเวอร์ชันล่าสุดก่อนบันทึก)
- **Manual Backup ก่อนแก้ไขข้อมูลจำนวนมาก (Bulk Edit / Scripted Edit)**:
  ให้สำรองไฟล์ `map.json` เก็บไว้ใน `backup_old/` พร้อมระบุวันที่/เหตุผลก่อนรันสคริปต์ใด ๆ เสมอ เช่น:
  ```powershell
  Copy-Item .\map.json ".\backup_old\map.json.before_$(Get-Date -Format 'yyyyMMdd_HHmmss')"
  ```
- **ขั้นตอน Restore (กู้คืนข้อมูล)**:
  1. หยุดเซิร์ฟเวอร์ชั่วคราว (หรือแจ้งผู้ใช้งานงดกด Save บน `builder.html`)
  2. สำรอง `map.json` ปัจจุบันเก็บไว้ตรวจสอบก่อน (หากจำเป็น) แล้วคัดลอกไฟล์สำรองจาก `backup_old/map.json.latest_bak` (หรือไฟล์ย้อนหลังใน `backup_old/`) มาทับ `map.json`:
     ```powershell
     Copy-Item .\backup_old\map.json.latest_bak .\map.json -Force
     ```
  3. ตรวจสอบความถูกต้องของ JSON และ Key หลักด้วย Python:
     ```powershell
     python -c "import json; d=json.load(open('map.json', encoding='utf-8')); assert all(k in d for k in ['buildings','floors','rooms','nodes','edges','mapping']); print('OK:', {k: len(d[k]) for k in d})"
     ```
  4. รีเฟรชหน้าเบราว์เซอร์ (`index.html` และ `builder.html`) หาก `builder.html` ถามกู้ `mch_map_draft` เก่า ให้กด Cancel (หรือล้าง `localStorage` ของ `127.0.0.1:8085`) เพื่อใช้ข้อมูลจากดิสก์ที่กู้คืนมา

### 2.5 ตาราง Troubleshooting ปัญหาที่พบบ่อย

| อาการ / ปัญหา | สาเหตุที่เป็นไปได้ | วิธีตรวจสอบและแก้ไข |
| :--- | :--- | :--- |
| รัน `python run.py` ไม่ขึ้น / Port 8085 ชน | มี Process อื่นหรือ instance เก่าเปิด Port `8085` ค้างอยู่ | ตรวจด้วย `netstat -ano \| findstr :8085` แล้วปิด Process เดิม หรือแก้ค่า `PORT` ใน `run.py` |
| กด Save แล้วขึ้นแจ้งเตือนว่าบันทึกร่างในเบราว์เซอร์แทนลงดิสก์ | ไม่ได้รันผ่าน `run.py` (เช่น เปิดผ่าน Live Server/Static Server อื่น) หรือ Backend หยุดทำงาน | รันเซิร์ฟเวอร์ด้วย `python run.py` แล้วเปิดผ่าน `http://127.0.0.1:8085/builder.html` จากนั้นกด Save ซ้ำ (หรือกดปุ่ม Export `#pubBtn` เพื่อดาวน์โหลด `map.json`) |
| หน้า `index.html` เปิดขึ้นมาแล้วค้าง/ว่างเปล่า หรือแผนที่ Campus หาย | ไฟล์ `map.json` เสีย syntax หรือไม่มีชั้น `flr_campus` (ซึ่งถูก hardcode เป็นชั้นเริ่มต้นใน `index.html`) | ตรวจ DevTools Console และตรวจ JSON ของ `map.json` ให้มี `flr_campus` ครบถ้วน หรือ Restore จาก `backup_old/` |
| แก้ข้อมูลใน Map Builder แล้วหน้า `index.html` ยังเห็นข้อมูลเก่า | มี `local draft` ค้างในเบราว์เซอร์แต่ยังไม่ได้บันทึกลงดิสก์ (`index.html` อ่านจาก `map.json` บนเซิร์ฟเวอร์เท่านั้น ไม่ได้อ่าน `localStorage`) | กลับไปที่ `builder.html` กด Save ให้ขึ้นสถานะ `savedToDisk: true` แล้วรีเฟรช `index.html` |
| `map.json` มีขนาดใหญ่ขึ้นมากหลังอัปโหลดรูปผังชั้น | การอัปโหลดรูปผ่าน `#planFile` แปลงรูปเป็น Base64 JPEG (`maxDim=1400`) ฝังลงใน `f.overlay.src` ของ `map.json` | ลดจำนวน/ขนาดรูปที่ฝังใน `overlay` หรือเก็บเป็นไฟล์ภาพแยกใน `img/` แล้วอ้างอิงผ่าน Path แทน |

### 2.6 Security & Deployment Notes
- **Localhost-only Binding**: `run.py` bind ที่ `127.0.0.1:8085` เท่านั้น จึงเข้าถึงได้จากเครื่องที่รันอยู่เท่านั้น
- **ไม่มีระบบ Authentication / Authorization**: Endpoint `POST /api/save-map` ไม่มี Auth, CSRF Token, Rate Limiting และไม่มีการจำกัดขนาด `Content-Length` ของ Request Body
- **การเปิดเผยไฟล์ทั้งโฟลเดอร์**: `SimpleHTTPRequestHandler` ใน `run.py` เสิร์ฟไฟล์ทั้งหมดใน `DIRECTORY` (รวมถึง `run.py`, ไฟล์ `.bak` และ `backup_old/`)
- **คำแนะนำสำหรับ Production / Multi-user**:
  - หากต้องการนำหน้า Viewer (`index.html`) ขึ้นใช้งานจริงให้ผู้ใช้ทั่วไปเข้าถึงผ่านเครือข่าย แนะนำให้เสิร์ฟเฉพาะไฟล์ Static ที่จำเป็นผ่าน Web Server/Reverse Proxy (เช่น Nginx) ที่ปิดไม่ให้เข้าถึง `backup_old/`, `*.bak`, `run.py` และ **แยกสิทธิ์/ปิดการเข้าถึง `builder.html` และ `/api/save-map`** ไว้หลัง Authentication หรือจำกัด IP เฉพาะทีมดูแลระบบเท่านั้น

---

## 3. ส่วนส่งต่อสำหรับ Developer / AI Agent (Technical Dev Handoff)

### 3.1 โครงสร้างไฟล์: Active Files vs Archived/Backup Files

> [!CAUTION]
> **กฎเหล็กในการแก้ไขไฟล์**: ให้แก้ไขเฉพาะ **Active Files** เท่านั้น ห้ามแก้หรืออ้างอิง Logic จากไฟล์ Backup/Archived เด็ดขาด

| ประเภท | ไฟล์ / โฟลเดอร์ | รายละเอียด |
| :--- | :--- | :--- |
| **Active (Code)** | `run.py` | Python 3 HTTP Server & `POST /api/save-map` |
| **Active (Code)** | `index.html` | 3D Isometric Viewer (inline `<script type="module">`) |
| **Active (Code)** | `builder.html` | โครงสร้าง HTML ของ Map Builder 2.0 |
| **Active (Code)** | `js/iso.js` | Shared Canvas 2D Isometric Renderer (ใช้ร่วมกันทั้ง Viewer และ Builder) |
| **Active (Code)** | `js/builder.js` | Logic ของ Map Builder 2.0 (2D SVG Editor, Inspector, Sync 3D) |
| **Active (Code)** | `js/common.js` | Client API Shim (`api()`), DOM helpers, Dijkstra routing (`localRouteTest()`) |
| **Active (Code)** | `css/app.css` | Stylesheet หลัก (มีทั้ง Builder 2.0 layout และ legacy kiosk styles) |
| **Active (Data/Asset)** | `map.json`, `img/mch_satellite.png` | ข้อมูลแผนที่หลัก (`219,427` bytes) และภาพถ่ายดาวเทียม Campus (`998,338` bytes) |
| **Active (Docs/Config)** | `AGENTS.md`, `README.md`, `.gitignore`, `HANDOFF.md` | คู่มือ Agent, README, กฎ ignore (`backup_old/`, `__pycache__/`, `*.pyc`) |
| **Archived / Backup (ห้ามแก้)** | `backup_old/` | โฟลเดอร์สำรองที่ gitignore ไว้ (มีไฟล์สำรองรุ่นเก่า 39 ไฟล์ และเป็นปลายทางของ `map.json.latest_bak`) |
| **Archived / Backup (ห้ามแก้)** | `map.json.bak` (`346,355` B), `map_editedA1-1.json` (`346,355` B), `js/iso.js.bak` (`106,089` B) | ไฟล์สำรองแบบ Static ใน root และ `js/` ใช้เพื่ออ้างอิงประวัติเท่านั้น |

*(หมายเหตุ: Git repository ปัจจุบันมี 3 commits ล่าสุดคือ `9bb955f`, `31b1eab`, `8b3bfc8`)*

### 3.2 รายละเอียดโมดูลและ Symbol สำคัญ

#### 1) `js/iso.js` — Shared Canvas 2D Isometric Renderer
- **Exports**:
  - Constants/Themes: `MOOD_EMOJI`, `PAL_LIGHT`, `PAL_DARK`, `PAL`, `setTheme(theme)` *(หมายเหตุ: `setTheme` ทำการ mutate object `PAL` ที่ export ออกไปแบบ in-place)*
  - Geometry & Color Helpers: `hexToRgb`, `shade`, `hash`, `centroid`, `pointInPoly`, `bbox`, `densityColor`, `densityText`
  - Class หลัก: `IsoMap`
- **กลไกการ Render และ Optimization**:
  - ใช้ `ResizeObserver` ปรับขนาด Canvas ตาม `devicePixelRatio` และมี `visibilitychange` เพื่อ fast-forward ตำแหน่งคนเดินหากแท็บถูกซ่อนนานกว่า 20 วินาที
  - ขับเคลื่อน Animation Loop ด้วย `requestAnimationFrame` (`_frame()`) และแคชพื้นหลัง/เงา Static ลง Offscreen Canvas `this._layer` ใน `_floorLayer()` (ตรวจสอบ Cache invalidation ด้วย `_layerKey`)
  - **Campus Mode (`f.style === 'campus'`)** ผ่าน `_buildCampus()`: สร้างฐานเกาะ 2.5D (`z: -4.2..0`), ถนน 3 ระดับ (`road` 14m, `walk` 6.2m, `path` 3.2m), ป้าย/เครื่องหมาย `portal` และ `gate`, สระน้ำ/วงเวียน (`_drawCampusPondAndRoundabout`), เงารวมแบบ Convex Hull, อาคารแบบ `toonShade` พร้อมเส้นแบ่งชั้นและหน้าต่างกลางวัน/กลางคืน, `decor` (`sign`, `carport`, `parking`, `field`, `buddha`, `flag`), รถวิ่งแบบ `Traffic` (ขับชิดซ้าย สูงสุด 26 คัน), ต้นไม้, เมฆ, กลีบดอกไม้ (กลางวัน) และหิ่งห้อย (กลางคืน)
  - **Interior Mode** ผ่าน `_buildFloor()`: วาดสนามหญ้าและทางเดินรอบอาคาร (`2.6m`), ตารางพื้น `2m`, รูปหลายเหลี่ยมห้อง, ผนังนอก/ในพร้อมเจาะช่องประตู, เฟอร์นิเจอร์/จุดบริการ (`_buildWindowRoom` สำหรับห้องยา/การเงิน, โต๊ะ, เตียง, เก้าอี้, ลิฟต์/บันได), ตัวละครเดิน (`_figure`), เส้นนำทางและป้ายชื่อแบบหลบการซ้อนทับ (`_labels`)
- **Events**: ส่ง Event `'hover'`, `'floor'`, และ `'roomclick'` ให้หน้าเรียกใช้งาน (เช่น `index.html` และ `builder.js`)

#### 2) `js/builder.js` & `builder.html` — Map Builder 2.0
- **UI & Tools**: จัดการเครื่องมือใน `.tools` (`select`, `rect`, `poly`, `road_main`, `road_inner`, `road_path`, `node`, `door`), ประวัติ Undo (`undoStack` สูงสุด 25 ขั้น), การสร้าง/เชื่อมจุดบนถนน (`findOrCreateRoadNode()`), และฟังก์ชันจัดวางผัง
- **Satellite Overlay**: ค่าเริ่มต้นใน `DEFAULT_MCH_OVERLAY` (`src: 'img/mch_satellite.png'`, `x: -175`, `y: 522`, `scale: 0.93`, `rot: -90`, `opacity: 0.55`, `visible: true`) พร้อม `ovDimsCache` ที่ตั้งขนาดภาพดาวเทียมล่วงหน้าไว้ที่ `{ w: 720, h: 873 }`
- **Live 3D Sync**: `initPreview3D()` สร้าง `previewMap = new IsoMap($('#isoPreview'), { traffic: true })` และเรียก `sync3D(resetCam)` ผ่าน `requestAnimationFrame` โดยคงสถานะมุมกล้อง (`scale`, `pan`, `angle`, `targetAngle`) เมื่อแก้ไขภายในชั้นเดิม
- **Inspector Tabs**:
  - `props`: แก้ไขขนาด, มุมหมุน, ความสูง/จำนวนชั้น, สีจาก `PASTEL_SWATCHES`, ประเภท `decor` (14 presets), `link_floor`, และปุ่ม Quick-add campus presets
  - `floor`: ตั้งค่า Overlay และเพิ่ม/ลบ/แก้ไข Floor & Building
  - `route`: ทดสอบเส้นทางผ่าน `POST /api/admin/route-test` และตรวจสอบความสมบูรณ์ของแผนที่ด้วย `checkMap()`
  - `mapping`: จับคู่ `depcode` ของระบบ HOSxP กับห้อง

#### 3) `js/common.js` — API Shim & Dijkstra Router
- **Exports**: `$(sel, root)`, `esc(s)`, `api(url, opts)`, `toast(msg, ms = 2600)`
- **`api(url, opts)` Virtual Routes**:
  - `GET /api/config` -> คืนชื่อโรงพยาบาล (`โรงพยาบาลศูนย์การแพทย์ มหาวิทยาลัยแม่ฟ้าหลวง (MCH)`)
  - `GET /api/admin/map` -> ดึง `map.json?v=${Date.now()}` และตรวจ `localStorage.getItem('mch_map_draft')`
  - `PUT /api/admin/map` -> เขียน `mch_map_draft` ลง `localStorage` ก่อน แล้ว `POST /api/save-map`; หากสำเร็จจะลบ `mch_map_draft` ออก
  - `POST /api/admin/publish` -> สร้าง Blob ดาวน์โหลด `map.json` จากฝั่ง Client
  - `/api/admin/hosxp-departments` -> Stub คืนค่า `[]`
  - `/api/admin/route-test` -> เรียกใช้ `localRouteTest(body.doc, body.from, body.to, body.accessible)`
  - URL อื่น ๆ -> ส่งผ่าน `fetch(url, ...)` ปกติ
- **`localRouteTest(doc, fromRoomId, toRoomId, accessibleOnly)`**:
  - อัลกอริทึม Dijkstra บนกราฟแบบไม่มีทิศทาง (`doc.nodes`, `doc.edges`) ใช้น้ำหนักเป็นระยะทางยูคลิด (`Math.hypot(a.x - b.x, a.y - b.y) || 1`)
  - เมื่อ `accessibleOnly` เป็นจริง จะข้าม edge ที่ `e.accessible === false` หรือ `e.kind === 'stairs'` และข้าม node ที่ `n.kind === 'stairs'`
  - รองรับการเชื่อมข้ามกลุ่ม/ข้ามชั้นผ่าน `n.link_group` (สำหรับ `kind` ใน `elevator`, `stairs`, `ramp`, `entrance`, `exit`, `portal`) ด้วยน้ำหนัก `8` *(หมายเหตุ: ข้อมูล node ใน `map.json` ปัจจุบันยังไม่ได้กำหนดค่า `link_group`)*
  - คืนค่า `{ ok: true, distance, points: [[floor_id, x, y], ...], steps }` หรือ `{ ok: false, reason }`

#### 4) `index.html` — 3D Isometric Viewer
- โหลด `js/common.js` (`esc`) และ dynamic import `./js/iso.js?v=` + `Date.now()`
- ฟังก์ชัน `init()` สร้าง `new IsoMap(canvas)`, ดึง `map.json?v=${Date.now()}`, เรียก `map.setMap(mapData)`, เติม `#floorSelect`, และตั้งค่าเริ่มต้นเป็น `flr_campus` เสมอ
- ระบบค้นหา `#searchInput` / `#searchResults`: ค้นหาแบบ case-insensitive substring จาก `name` หรือ `short_name` (สูงสุด 10 รายการ) โดยกรองห้องที่ `kind === 'corridor'`, ไม่มีชื่อ, `decor` เป็น `roundabout`/`pond`, หรือชั้นไม่อยู่ในระบบออก
- **หมายเหตุ**: `index.html` ยังไม่ได้ต่อเชื่อม UI สำหรับค้นหาเส้นทาง (`map.setRoute()`)

#### 5) `css/app.css`
- กำหนด CSS Variables ใน `:root` (โดย block ล่าง L327–348 override ค่าหลักเป็น `--brand: #d94c91`, `--teal: #087f79`, `--bg: #edf4f2`)
- มีทั้ง style ของหน้า Kiosk/Patient เดิม และ Layout ของ Builder 2.0 (`.builder` 3-column grid `62px 1fr 370px`, `.workarea` `1fr 1fr` split / `.no-3d`, `.preview3d`, `.panel`) พร้อม Media Query ที่ `1100px` และ `900px`

#### 6) `run.py`
- คลาส `ReusableTCPServer` (inherit `socketserver.TCPServer`, `allow_reuse_address = True`)
- คลาส `Handler` (inherit `http.server.SimpleHTTPRequestHandler`) override `end_headers()` (no-store headers) และ `do_POST()` (`/api/save-map`)

---

### 3.3 โครงสร้างและสถิติปัจจุบันของ `map.json`

ข้อมูล ณ วันที่จัดทำเอกสาร (`map.json` ขนาด `219,427` bytes):

- **ยอดนับ Top-level Keys ทั้ง 6 รายการ**:
  - `buildings`: **14**
  - `floors`: **15**
  - `rooms`: **315** (`service`: 271, `counter`: 27, `building`: 17)
  - `nodes`: **181** (unspecified/`null`: 125, `junction`: 48, `portal`: 5, `gate`: 3)
  - `edges`: **63** (`road`: 38, `walk`: 20, `path`: 5)
  - `mapping`: **61**

- **รายชื่อชั้นทั้งหมด (15 ชั้น)**:

| `id` | `name` | `building_id` | `level` | ขนาด (`width` x `height`) | `style` | `rooms` | `nodes` |
| :--- | :--- | :--- | :---: | :---: | :---: | :---: | :---: |
| `flr_campus` | `ภาพรวม` | `bld_campus` | 14 | `600 x 600` | `campus` | 17 | 56 |
| `flr_mch_1` | `ชั้น 1` | `bld_mch_a1` | 1 | `100 x 70` | `null` | 9 | 12 |
| `flr_mch_2` | `ชั้น 2` | `bld_mch_a1` | 2 | `100 x 70` | `null` | 9 | 12 |
| `flr_mch_3` | `ชั้น 3` | `bld_mch_a1` | 3 | `100 x 70` | `null` | 12 | 15 |
| `flr_mch_4` | `ชั้น 4` | `bld_mch_a1` | 4 | `100 x 70` | `null` | 10 | 13 |
| `flr_mch_5` | `ชั้น 5` | `bld_mch_a1` | 5 | `100 x 70` | `null` | 6 | 9 |
| `flr_mch_6` | `ชั้น 6` | `bld_mch_a1` | 6 | `100 x 70` | `null` | 5 | 8 |
| `flr_mch_7` | `ชั้น 7` | `bld_mch_a1` | 7 | `100 x 70` | `null` | 19 | 7 |
| `flr_mch_8` | `ชั้น 8` | `bld_mch_a1` | 8 | `100 x 70` | `null` | 19 | 7 |
| `flr_mch_9` | `ชั้น 9` | `bld_mch_a1` | 9 | `100 x 70` | `null` | 19 | 7 |
| `flr_mch_10` | `ชั้น 10` | `bld_mch_a1` | 10 | `100 x 70` | `null` | 38 | 7 |
| `flr_mch_11` | `ชั้น 11` | `bld_mch_a1` | 11 | `100 x 70` | `null` | 38 | 7 |
| `flr_mch_12` | `ชั้น 12` | `bld_mch_a1` | 12 | `100 x 70` | `null` | 38 | 7 |
| `flr_mch_13` | `ชั้น 13` | `bld_mch_a1` | 13 | `100 x 70` | `null` | 38 | 7 |
| `flr_mch_14` | `ชั้น 14` | `bld_mch_a1` | 14 | `100 x 70` | `null` | 38 | 7 |

- **Schema Fields (Union ของ Key ที่พบจริงในแต่ละ Entity)**:
  - `buildings`: `id`, `code`, `name`, `sort`
  - `floors`: `id`, `building_id`, `level`, `name`, `width`, `height`, `plan_image`, `plan_opacity`, `style`, `overlay`
  - `rooms`: `id`, `floor_id`, `code`, `name`, `short_name`, `kind`, `polygon`, `door_node_id`, `color`, `capacity`, `seats`, `desk`, `decor`, `height`, `levels`, `link_floor`, `_roofH`
  - `nodes`: `id`, `floor_id`, `x`, `y`, `kind`, `name`
  - `edges`: `id`, `node_a`, `node_b`, `kind`, `accessible`
  - `mapping`: `id`, `depcode`, `dep_name`, `room_id`, `wait_room_id`, `room_hint`, `for_main_dep`, `is_default`, `stage`, `priority`, `queue_prefix`, `servers`, `avg_service_min`

---

### 3.4 ข้อควรระวัง, ข้อจำกัด (Known Gaps) และแนวทางพัฒนาต่อ

#### Conventions สำคัญ (อ้างอิง `AGENTS.md`)
1. **No Build / Standard ES Modules**: เขียนไฟล์ใน `js/*.js` เป็น Browser ES Modules มาตรฐาน ใช้ Relative import ลงท้ายด้วย `.js` เสมอ
2. **Safe `map.json` Edits**: เขียนด้วย UTF-8 (`ensure_ascii=False`), สำรองไฟล์ไป `backup_old/` ก่อนแก้ไขจำนวนมาก และ **ห้ามลบชั้น `flr_campus`**
3. **Image-to-Floormap Pipeline**: หากได้รับมอบหมายให้แปลงรูปภาพแปลนพื้นเป็นข้อมูลแผนที่ ให้อ่านคู่มือ `../.agents/image-to-floormap-pipeline.md` ก่อนเริ่มงาน

#### Known Hardcoded Values & Gotchas ในโค้ดปัจจุบัน
- **การ Hit-test อาคารสูงใน `js/iso.js`**: ฟังก์ชัน `_findRoom()` (L1420) ใช้ค่าความสูง `r.link_floor ? 6 : 4` ในการตรวจจับเมาส์แทน `r.height`/`r._roofH` ทำให้การคลิก/ชี้บริเวณหลังคาส่วนบนของอาคารสูง (>6m) อาจไม่ตรงตำแหน่ง
- **Click-to-enter อาคาร**: `_click()` (L1456) ใน `js/iso.js` ตรวจเฉพาะ `this.floorId === 'flr_campus'` สำหรับการคลิกเข้า `link_floor`
- **ความสูง/สะพานเชื่อม Hardcoded ใน `_buildCampus()`**: มีการระบุ fallback height สำหรับ ID อาคารเฉพาะกลุ่ม (`c_ari`, `c_flat6`, `c_dial`, `c_ipdf`, `c_old`, `c_fitness`, `c_b_*`, `c_laundry`, `c_sew`, `c_wc2`, `c_o2`) และทางเชื่อมลอยฟ้า (`c_ari` <-> `c_fitness`) รวมถึงป้าย `_sign()` (L2217–2224) ที่ hardcode ข้อความ `'ศูนย์การแพทย์'`, `'มหาวิทยาลัยแม่ฟ้าหลวง'`, `'MFU MEDICAL CENTER'` โดยไม่ใช้ `it.text`
- **Canvas Performance**: ในโหมด Campus มีแอนิเมชันต่อเนื่อง (~30fps) และช่วง Rise animation 0.9 วินาทีแรกจะ invalidate `_floorLayer` ทุกเฟรม
- **Overlay 2D vs 3D ใน `js/builder.js`**: `f.overlay` ใช้แสดงผลเฉพาะบน 2D SVG เท่านั้น (3D ใช้ `f.plan_image` และ `sync3D()` ไม่ได้สั่งโหลด `Image` ใหม่ให้ `plan_image`), การอัปโหลดรูปผ่าน `#planFile` เก็บเป็น base64 data URL ใน `map.json` ซึ่งอาจทำให้ไฟล์และ `localStorage` โตเร็ว
- **Node Kind Selector & Multi-floor Routing**:
  - `nodeKind` ใน `js/builder.js` ตั้งค่าเริ่มต้นเป็น `'corridor'` และยังไม่มีตัวเลือกชนิด Node ก่อนวางใน `propsHtml()` (แม้ `bindPanel` จะรองรับ event ไว้แล้ว)
  - `index.html` ยังไม่มี UI ค้นหาเส้นทาง (แม้ `IsoMap.setRoute()` และ `localRouteTest()` จะพร้อมใช้งานแล้ว) และข้อมูล `nodes` ใน `map.json` ยังไม่มี `link_group` สำหรับเชื่อมเส้นทางข้ามชั้นอัตโนมัติ

#### Verification Checklist หลังแก้ไขโค้ดหรือข้อมูล
- [ ] **หลังแก้ไข `map.json`**:
  - ตรวจสอบ JSON syntax ด้วย UTF-8 และยืนยันว่ามีครบทั้ง 6 top-level keys (`buildings`, `floors`, `rooms`, `nodes`, `edges`, `mapping`)
  - ยืนยันว่า `flr_campus` ยังคงอยู่และโหลดบน `index.html` ได้โดยไม่มี Console error
- [ ] **หลังแก้ไข `js/iso.js`**:
  - ทดสอบเปิดทั้ง `http://127.0.0.1:8085/index.html` (สลับชั้น, ค้นหาห้อง, สลับธีม Light/Dark, ปุ่มหมุน/ซูม)
  - ทดสอบเปิด Live 3D Preview ใน `http://127.0.0.1:8085/builder.html` (แก้ไขรูปทรงห้องแล้วตรวจว่า 3D อัปเดตและคลิกเลือกห้องจาก 3D กลับไปที่ 2D ได้)
- [ ] **หลังแก้ไข `run.py` หรือ `js/common.js`**:
  - ทดสอบกด Save ใน `builder.html` แล้วตรวจว่า API `POST /api/save-map` ตอบ `200 OK`, `backup_old/map.json.latest_bak` ถูกสร้าง/อัปเดต และ `mch_map_draft` ถูกล้างออกจาก `localStorage`
