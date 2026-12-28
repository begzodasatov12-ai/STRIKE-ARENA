# STRIKE ARENA — 3D asset setup

Copy the downloaded assets into these exact paths:

- `public/models/strike_soldier.glb` — rigged soldier with Idle/Walk/Run clips. Source: https://vinish.dev/free-3d-models/soldiers (CC BY 4.0; include credit to vinish.dev in the game credits).
- `public/models/warehouse.glb` — industrial warehouse GLB. Source: https://mint.gg/free-3d-warehouse-models (choose Industrial Metal Warehouse; CC0).
- `public/models/container_40ft.glb` — 40 ft container GLB. Source: https://tevy.dev/models/shipping-container-40ft (CC0).
- `public/hdri/desert_hdri.hdr` — download the 4K HDR from https://polyhaven.com/a/goegap (CC0).
- `public/textures/sand_color.jpg`, `sand_normal.jpg`, `sand_roughness.jpg` — from https://polyhaven.com/a/sand_01 (CC0); rename the matching maps.
- `public/textures/ground_color.jpg`, `ground_normal.jpg`, `ground_roughness.jpg` — from https://ambientcg.com/view?id=Ground096A (CC0); use the 2K JPG maps and rename the matching maps.

The arena loads these local files from `/models`, `/hdri`, and `/textures`. The soldier pack includes idle, walk and run; it does not advertise a jump clip. A compatible jump animation must be added/retargeted separately before skeletal jump animation can be enabled.

Keep texture downloads at 2K and HDRI at 4K for a reasonable browser payload. Do not upload the ZIP archives; extract the actual maps and GLB files first.
