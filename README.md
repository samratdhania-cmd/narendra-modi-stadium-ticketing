# Narendra Modi Stadium (Motera, Ahmedabad) • 130,000 Capacity 3D Digital Twin

An ultra-realistic, high-density 3D virtual venue and ticketing platform for **Narendra Modi Stadium** (Ahmedabad, India) — the world's largest cricket stadium with a 130,000+ seating capacity.

---

## 🌟 Realistic Architecture & Enhancements

1. **Realistic 3D Molded Stadium Chairs (No More Cubes!)**:
   - Each individual chair features an authentic molded stadium bucket seat:
     - **Ergonomic backrest** angled backwards (~9 degrees).
     - **Contoured horizontal seat pan** cushion tilted slightly back.
     - **Central steel mounting stanchion** connected to the concrete step.
     - **Left and right armrests and pivot hinge brackets**.
   - Rendered using `THREE.InstancedMesh` with specular stadium chair materials.

2. **100% Individual Seat Selection & Seamless In-POV Seat Switching**:
   - Direct $O(1)$ array mapping by `instanceId`.
   - **Click any seat in 360° POV view**: Smoothly swoops the camera directly into any adjacent seat (above, below, left, right) or across the arena without exiting POV mode.
   - **Adjacent Seat Quick Hopping**: Dedicated HUD buttons to step instantly to:
     - ▲ **Row Above** (Row + 1)
     - ▼ **Row Below** (Row - 1)
     - ◀ **Left Seat** (Seat - 1)
     - ▶ **Right Seat** (Seat + 1)
   - Real in-seat ticket price and sightline card displayed directly on the HUD.

3. **Authentic Upper Tier Chevrons & South Pavilion "G C A" Lettering**:
   - **Surrounding Grandstands**: Exact multi-layered double chevron zig-zag pattern (Deep Royal Navy Blue `#122038`, Burnt Terracotta Orange `#b83a04`, and Golden Saffron `#e89e08`) spanning all 28 rows across 11 grandstand bays.
   - **South Pavilion Upper Stand**: Solid Royal Navy Blue with bold, crisp Golden Saffron **"G C A"** letters.
   - **Lower Bowl (Sections A – H)**: All 28 rows uniform Deep Burnt Terracotta Stadium Orange (`#b83a04`).
   - Balanced daylight lighting (exposure calibrated to 1.0) eliminating all washed-out mint tones.

4. **Stunning Realistic Outside Environment**:
   - **Daylight Atmospheric Sky Dome**: Procedural sky gradient with soft cumulus clouds and warm horizon haze.
   - **Paved Arrival Plaza Promenade**: Textured stone paver tiles with concentric light-stone rings and radial walkways.
   - **4 Iconic Helical Spectator Pedestrian Ramps**: Modeled at NE, NW, SE, SW corners of the stadium grounds.
   - **64 Realistic 3D Palm Trees**: Planted along the concourse and outer garden belts with curved trunks and lush fronds.
   - **8 Grand Entrance Gate Portals**: Canopies with illuminated orange signboards ("GATE 1" to "GATE 8").
   - **Exterior Architectural Facade & 4 High-Mast Pylons**: 56 vertical louvers, glass lobbies, and 58m floodlight towers.

5. **Authentic 20-Seat Gangway Aisle Gaps**:
   - Every row features concrete walking stairways / vomitory aisles spaced precisely every 20 seats (`s % 20 == 0`).

6. **Photorealistic Cricket Outfield**:
   - Deep lush emerald turf (`#18451f` and `#225828` mower stripes) with 30-yard fielding circle and boundary LED ribbon.
   - Central 5-pitch clay square block (`#947b59`) with highlighted match pitch and white chalk creases.

---

## 🛠️ Languages & Files

| File | Language | Purpose |
| :--- | :--- | :--- |
| [index.html](file:///C:/Users/samra/arena-3d-ticketing/index.html) | HTML5 | Web structure, 3D canvas container, HUD reticle, booking modal |
| [styles.css](file:///C:/Users/samra/arena-3d-ticketing/styles.css) | CSS3 | Dark glassmorphism, official map color themes, animations |
| [app.js](file:///C:/Users/samra/arena-3d-ticketing/app.js) | JavaScript (ES6+ / Three.js) | Procedural chair geometry, 130k instancing, 100% seat selection, grass canvas, camera animations |
| [stadium_3d.c](file:///C:/Users/samra/arena-3d-ticketing/stadium_3d.c) | C99 (Raylib) | Native 3D desktop application with chair geometry, 20-seat aisle gaps, and POV camera |
| [ticketing_engine.c](file:///C:/Users/samra/arena-3d-ticketing/ticketing_engine.c) | ANSI C | Pure C standalone ticketing engine with 3D Euclidean distance math and ticket issuance |
| [build.bat](file:///C:/Users/samra/arena-3d-ticketing/build.bat) | Batch | Windows compiler script for the C engines |

---

## 🚀 How to Run It Right Now

1. Go to your project folder:
   ```
   C:\Users\samra\arena-3d-ticketing
   ```
2. Double-click **[index.html](file:///C:/Users/samra/arena-3d-ticketing/index.html)** in Windows Explorer.
3. It opens directly in your default browser (Chrome, Edge, Brave, etc.) with 60 FPS performance and zero server setup required!
