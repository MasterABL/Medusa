# Refinement: genetics and organic functions

Genetics: object-space multiscale material noise for soil, wood, leaf, pods and seeds, with color and microrelief, revised lighting and field/cell framing. These are still didactic models, not photoreal scans or microscope imagery.

Organic: Blender exports individual named atoms and bonds. Run `blender -b --python scripts/education/blender_enem_recovery.py -- public/lessons --chem-only`. The viewer raycasts actual meshes, isolates molecules, centers on selected atoms/bonds, shows neighbor/valence information, and animates a three-stage assembly (carbon skeleton, oxygen functional groups, hydrogen). Assembly is didactic, not a simulated chemical reaction. Aromatic bonds use a Kekulé representation.

Checks: standalone TypeScript with project ES5 target and 16 Vitest cases; Chromium component harness, three viewports; full deployment must pass Vercel build before sharing.
