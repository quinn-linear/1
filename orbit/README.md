# Orbit

Run npm ci and npm run build here, then open Orbit.html in a WebGL 2 desktop browser. Share the generated file directly. No server, workspace credentials, or network connection required. The bundled Three.js license is included in the file.

WASD moves, Shift boosts, Space jumps, move the mouse or use arrow keys to look (Esc releases the cursor; click the scene to recenter. Menus release the cursor automatically), E interacts and M opens station selection. Missions are independent simulations of the Aurora launch. Complete all eight to unlock the final check. Only your best score is stored locally.

On touch screens, steer with the left stick, drag to look and tap ↑ to jump. The map links to the central orb, observation deck and Sun Engine. Tap a card and then its destination instead of dragging on mobile. Music starts only on request.

Cinema: extract the package and run python3 launch.py (Windows: py launch.py) from the extracted folder. This starts a loopback-only server for Orbit.html and opens the game. Keep it running until finished; Ctrl+C stops it. Alternatively serve Orbit.html from an HTTP(S) static site. Select Map → Cinema → Now showing. YouTube requires internet access and embedding permission. Opening the HTML directly still supports the rest of the game.

Library: Map → Library, then E to browse or aim at a book cover and press E to open it. Reading notes work offline. Original posts require internet.

The repository production build generates public/orbit.html from the same standalone source. Use /orbit.html on a Vercel preview; access follows the existing deployment protection settings.
