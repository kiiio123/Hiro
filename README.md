# KIO — Beyond the Code

A cinematic personal developer portfolio with original SVG scenery, layered parallax, Canvas particles and scroll-triggered chapter transitions. No game assets are used.

## Development

Requires Node.js 18 or newer. Run `npm install`, then `npm run dev`. Run `npm test` for motion utility tests and `npm run build` to produce the deployable `dist/` directory. Alternatively, serve the repository root over HTTP (for example, `python -m http.server 8000`); ES modules require HTTP rather than file://.

## Structure

- index.html — semantic chapter layout
- styles/main.css — responsive design, typography, scenes and motion
- src/main.js — scroll controller, navigation and reveals
- src/motion.mjs — pure motion utilities
- src/particles.js — Canvas atmosphere, paused offscreen
- assets/ — original vector scenery and emblem
- tests/ — Node.js motion utility tests

The site supports reduced motion, keyboard navigation, mobile menus and relative asset paths. Project visuals are illustrative mockups; the HIRO ticket project is a prototype. GitHub Pages or another static host can serve the root or the build output. Repository visibility has not been changed.
