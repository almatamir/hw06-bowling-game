# Computer Graphics - Exercise 6 - Interactive Bowling Game

## Group Members
- Alon Morad (211604871)
- Alma Tamir (322818378)

## How to Run
1. Clone this repository to your local machine
2. Make sure you have Node.js installed
3. Install dependencies: `npm install`
4. Start the local web server: `node index.js`
5. Open your browser and go to http://localhost:8000

## Controls
| Key | Action |
|-----|--------|
| `← →` | Move ball left / right along the foul line |
| `↑ ↓` | Adjust aim direction (rotates launch angle) |
| `Space` | Start the power meter; press again to lock power and release the ball |
| `R` | Reset pins / start a new game |
| `O` | Toggle orbit camera |
| `1` | Bowler's view (default) |
| `2` | Top-down overhead view |
| `3` | Side view (full runway) |
| `4` | Pin-end view |
| `5` | Ball close-up |

## Features Implemented
- **Aiming system** — move ball along foul line and rotate aim direction with arrow keys; a 3D yellow arrow on the lane shows the aim direction in real time
- **Oscillating power meter** — Space starts it, Space again locks and releases
- **Ball physics** — velocity integrated with delta time, friction deceleration, visual ball spin
- **Gutter detection** — ball locks into the gutter channel and scores 0
- **Pin collision** — sphere vs. bounding cylinder distance test
- **Pin toppling** — animated rotation about the contact axis with gravity ease-in
- **Pin-to-pin propagation** — falling pins knock their neighbours
- **10-frame scoring** — correct strike/spare bonus rules, running cumulative total, standard notation (X, /, -)
- **10th frame bonus rolls** — 3 rolls on strike or spare, pins reset correctly
- **Ball-tracking camera** — smooth follow cam during roll, close-up on pin impact
- **5 camera presets** — keys 1–5
- **Responsive** — canvas resizes with the browser window
- **Shadows** — all objects cast and receive shadows

## Bonus Features
- 3D aim direction arrow on the lane surface (in front of the ball)
- Ball-tracking camera with close-up on first pin hit
- 5 named camera preset views (keys 1–5)

## Known Issues / Limitations
- Physics is simplified (no spin curve / hook)
- Pin-to-pin propagation uses a fixed distance threshold rather than a full rigid-body simulation

## Gameplay Video
`bowling_video.mp4`

## Screenshots
| Aiming | Mid-roll | Scorecard |
|--------|----------|-----------|
| ![aiming](צילום%20מסך%202026-06-26%20ב-21.54.40.png) | ![rolling](צילום%20מסך%202026-06-26%20ב-21.55.25.png) | ![scorecard](צילום%20מסך%202026-06-26%20ב-21.56.15.png) |

## External Assets / Libraries
- [THREE.js r128](https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js) — loaded via CDN, used for all 3D rendering
- `src/OrbitControls.js` — vendored directly from the THREE.js r128 examples (no modifications)
- No external 3D models, textures, or audio — all geometry is procedural

## Technical Details
- Built with THREE.js r128 (loaded via CDN)
- Hand-written physics — no external physics engine (no cannon-es, ammo.js, etc.)
- ES module structure; Express serves static files from `/src`
