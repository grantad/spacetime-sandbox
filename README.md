# Spacetime Sandbox

An interactive 3D visualization of Einstein's General Theory of Relativity. Place massive objects on a spacetime fabric mesh and watch it curve. Launch photons and test masses to see them follow geodesics.

## Features

- **Interactive spacetime fabric** — A deformable 3D mesh that curves in response to placed masses
- **Multiple object types** — Planets, stars, and black holes with distinct visual styles and curvature strengths
- **Particle launching** — Photons (null geodesics) and test masses (timelike geodesics) with visible trails
- **GR vs Newton toggle** — Compare curved spacetime (Einstein) with flat space + force (Newton)
- **Adjustable mass** — Slider to control the mass of placed objects
- **Adjustable grid resolution** — More grid detail for finer curvature visualization

## Physics

### General Relativity Mode
Mass deforms the spacetime fabric mesh using a Schwarzschild-inspired metric. Particles follow geodesics through the curved geometry — there is no gravitational "force." Photons maintain constant speed but have their direction deflected.

### Newtonian Mode
The grid stays flat (space is not curved). Particles are deflected by an inverse-square force (F = GMm/r²). This allows direct visual comparison between the two theories.

### Key Concepts Demonstrated
- Gravity as spacetime curvature, not a force
- Geodesic motion (straightest paths through curved space)
- Gravitational lensing (photon deflection near massive objects)
- The equivalence of different gravity theories for weak fields
- Black hole geometry (extreme curvature)

## Getting Started

No build tools required. Just open `index.html` in a modern browser.

```bash
# Clone the repo
git clone https://github.com/yourusername/spacetime-sandbox.git
cd spacetime-sandbox

# Open in browser
open index.html
# or
python3 -m http.server 8000
# then visit http://localhost:8000
```

## How to Use

1. **Place objects** — Select Planet, Star, or Black Hole, then click on the grid
2. **Adjust mass** — Use the mass slider before placing
3. **Launch particles** — Select Photon or Test Mass, then click and drag to set direction
4. **Compare theories** — Toggle between GR (Curved) and Newton (Flat) to see the difference
5. **Orbit camera** — Left-click drag to rotate, scroll to zoom, right-click drag to pan

## Tech Stack

- [Three.js](https://threejs.org/) r128 — 3D rendering
- Vanilla JavaScript — No framework dependencies
- CSS3 — UI styling with glassmorphism

## License

MIT
