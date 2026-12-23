# Apex Coast

A single-player 3D racing game built with JavaScript, WebGL 2 and Web Audio. Race a rear-wing coupe along a coastal city circuit, or try to beat a solo time. All scenery, cars and sounds are created in code.

## Play

Open `index.html` in a current desktop browser with all the files in this folder together. No installation, server or network connection is required. For GitHub Pages, place these files at the root of the published directory.

Choose a circuit, event and paint colour, then select **Start Engine**. Hold W through the countdown. Use short steering inputs, brake before the turn and apply nitro on the straight. Release Shift to let the nitro recharge.

- **Pacific Run** covers 2.17 km per lap with an extended waterfront straight.
- **Harbour Bend** covers 2.75 km per lap with tighter changes of direction.
- **Race** starts you sixth against five computer-controlled drivers for two laps. Choose Easy, Normal or Pro.
- **Time Trial** gives you one standing-start lap. The clock starts at the green light, including the short approach to the line.

## Controls

| Input | Action |
| --- | --- |
| W or ↑ | Accelerate |
| S or ↓ | Brake, then reverse |
| A and D or ← and → | Steer |
| Shift | Nitro while accelerating |
| Space | Handbrake |
| C | Cycle between chase, high chase and hood views |
| Hold B | Look behind |
| R | Reposition on the current section of road |
| P or Esc | Pause or resume |
| M | Toggle sound |
| F | Toggle fullscreen when supported |

Touch controls cover steering, throttle, braking and nitro. Landscape orientation works best.

## Performance and scope

For smoother play on a slower laptop, click **HD** to switch to **SD**. The compatibility renderer runs on the CPU when WebGL 2 is unavailable. It uses the same geometry with simpler lighting and can be slower. Personal best times use local browser storage when available. Scores do not sync between devices.

The game uses assisted arcade steering and simplified collisions on closed circuits. It has one vehicle model with six paint finishes, no open-world exploration and no online multiplayer.

## Source guide

| File | Purpose |
| --- | --- |
| index.html and style.css | Menus, race instruments and controls |
| engine.js | Camera, shaders, geometry and dynamic tyre marks |
| software.js | Software rasterizer with depth testing and perspective-correct textures |
| coupe.js | Body, glass, lights, wheels and spoiler geometry |
| world.js | Course generation, coastal scenery and track furniture |
| audio.js | Engine harmonics, rival engines, skids and impact sounds |
| race.js | Driving, opponents, lap counting, cameras and results |
