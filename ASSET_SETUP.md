# STRIKE ARENA — real-time 3D asset pack

The repository includes an automated GitHub Actions workflow at `.github/workflows/download-assets.yml`. Run it once from the repository's **Actions** tab if it has not started automatically. It downloads the files below and commits them into `public/`.

## Files installed by the workflow

### Models
- `public/models/strike_soldier.glb` — rigged infantry character with Idle, Walk and Run clips. Source: https://vinish.dev/free-3d-models/soldiers . License: CC BY 4.0; add credit to Vinish.Dev in the game credits. The model is a game-ready mid-poly asset, not a photoreal 4K cinematic hero model. The pack does not include a Jump clip.
- `public/models/warehouse.glb` — Steel Warehouse, 25,130 triangles, three LODs. Source: https://tevy.dev/models/warehouse . License: CC0 1.0.
- `public/models/container_40ft.glb` — 40 ft Shipping Container, 11,996 triangles, three LODs. Source: https://tevy.dev/models/shipping-container-40ft . License: CC0 1.0.

### Lighting and PBR
- `public/hdri/desert_hdri.hdr` — Goegap 4K desert HDRI. Source: https://polyhaven.com/a/goegap . License: CC0.
- `public/textures/ground_color.jpg` and `sand_color.jpg`
- `public/textures/ground_normal.jpg` and `sand_normal.jpg`
- `public/textures/ground_roughness.jpg` and `sand_roughness.jpg`

The texture maps are downloaded from ambientCG Ground 096 A (2K JPG). Source: https://ambientcg.com/view?id=Ground096A . License: CC0. The same desert ground material is used for both sand and the yard in this first asset pass; dedicated asphalt maps can be added in the next pass.

## Notes
- GLB models contain their own material/texture data where provided.
- The browser code loads these exact paths with Three.js GLTFLoader, RGBELoader and PBR texture maps.
- The game uses a capped renderer pixel ratio and a 2K material set to keep mobile performance reasonable.
- A compatible Jump animation has not yet been added. Do not treat jump animation as implemented.
