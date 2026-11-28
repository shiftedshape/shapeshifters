# Ticker 3D objects

The keycap, pixel hand (maker `hand`), layer stack, pen tool (maker `pentool`), sparkle, selection frame, bezier anchor and "Aa" in the home ticker are
rendered with three.js: brand-colour face, near-black extruded sides.

To add or change one:

1. `npm i three@0.170.0` in this folder, copy `inter.woff2` from
   `node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2`.
2. Add a maker in `render.html` (`makers.<name>`), serve the folder (`python3 -m http.server 4410`).
3. `python3 shoot.py '{"<name>":[rotX,rotY,rotZ,0.95]}'` writes `out/<name>.png` (1024px, transparent).
4. Trim, save as webp (max 320px) in `public/images/ticker/`, then add it to `objects` in
   `src/components/Ticker.astro`.
