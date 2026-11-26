# Narendra Modi Stadium (Motera, Ahmedabad) • Realistic 3D Virtual Venue

An ultra-realistic, high-density 3D digital twin and ticketing web platform for **Narendra Modi Stadium** (Ahmedabad, India) — the world's largest cricket stadium with a 132,000 seating capacity.

---

## 🌟 Realistic Architecture & Enhancements

1. **High-Density Seating (~16,000+ Instanced 3D Seats at 60 FPS)**:
   - Uses `THREE.InstancedMesh` with real folding chair geometry (ergonomic backrest + seat cushion + support leg).
   - **Lower Bowl (Sections A – H + South Premium)**: Authentic, vibrant **Motera stadium orange** (`#ff4a00` / `#f24000`), accurately matching the sea of orange seats seen in real match photos.
   - **Upper Bowl (Sections J – R)**: Authentic **Navy Blue (`#10253f`) and Golden-Yellow (`#f59e0b`) chevron / GCA geometric patterns** across all upper grandstands.
   - Realistic aisle stairways (vomitories) cutting through every 12 seats.

2. **Authentic Stadium Dimensions & Ground Details**:
   - **Lush Circular Outfield (46m radius)** with concentric circular mowing stripes, criss-cross grass sheen, and 30-yard fielding circle.
   - **Central 5-Pitch Square Block**: Authentic clay strip square featuring the highlighted match pitch, practice turf strips, crease markings, and 3D wooden wickets with bails.
   - **Sight Screens**: Authentic tall white sight screens at Pavilion End (Stand B) and Adani End (Stand G).
   - **Player Dugouts**: Covered acrylic team dugouts along the boundary sideline.
   - **Continuous 360° LED Boundary Screen**: Outer concrete concourse apron and digital boundary sponsor barrier.

3. **Middle Tier Corporate Suites & Glowing LED Fascia Ribbon**:
   - 2-level luxury Corporate Suite band between the lower and upper bowls with tinted panoramic glass hospitality windows.
   - High-resolution glowing 360° LED fascia ribbon displaying official branding (*GUJARAT CRICKET ASSOCIATION*, *NARENDRA MODI STADIUM*, *ICC WORLD CUP*, *TATA IPL*).

4. **Tensile Canopy Roof & 360° Circular Floodlight Ring**:
   - Cantilevered white PTFE fabric canopy roof supported by 28 outer steel columns and radial cantilever trusses.
   - Continuous 360-degree high-intensity circular LED floodlight ring ribbon beneath the inner roof edge (eliminating pitch shadows).

5. **Pitch Sightline POV (Virtual Seat View)**:
   - Locks camera to human sitting eye-level (+1.15m height).
   - Real-time calculations for:
     - **Distance to pitch** (e.g. `52.4 m` in lower bowl, `78.2 m` in upper tier).
     - **Elevation** (`+2.4 m` to `+22.0 m`).
     - **Match View Angle** (`Behind Bowler / Pavilion End`, `Cover / Mid-Wicket`, `Deep Point / Square Leg`).
     - 360° panoramic head rotation from the seat.

---

## 🛠️ Languages & Libraries Used

| Layer | Language / Technology | Purpose |
| :--- | :--- | :--- |
| **3D Engine** | **Three.js (WebGL)** | Procedural stadium geometry, `InstancedMesh` rendering, lighting & materials |
| **Programming Language** | **JavaScript (ES6+)** | Matrix math, instanced raycasting, color buffer updates, sightline algorithms |
| **Camera Animation** | **GSAP 3** | Cinematic camera interpolation between aerial view and in-seat POV |
| **Markup & Structure** | **HTML5** | Layout, pitch sightline HUD reticle, slide-in booking drawer, ticket stub |
| **Styling & Aesthetics** | **CSS3** | Glassmorphism (`backdrop-filter: blur()`), Motera orange & navy theme |

---

## 🚀 How to Run It Right Now

1. Go to your project folder:
   ```
   C:\Users\samra\arena-3d-ticketing
   ```
2. Double-click **`index.html`** in Windows Explorer.
3. It opens directly in your default browser (Chrome, Edge, Brave, etc.) without needing any server or dependencies!
