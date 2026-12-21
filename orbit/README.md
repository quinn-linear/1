# Orbit

Run npm ci and npm run build here, then open Orbit.html in a WebGL 2 desktop browser. Share the generated file directly. No server, workspace credentials, or network connection required. The bundled Three.js license is included in the file.

WASD moves, Shift boosts, Space jumps, move the mouse or use arrow keys to look (Esc releases the cursor; click the scene to recenter. Menus release the cursor automatically), E interacts and M opens station selection. Missions are independent simulations of the Aurora launch. Complete all eight to unlock the final check. Only your best score is stored locally.

On touch screens, steer with the left stick, drag to look and tap ↑ to jump. The map links to the central orb, observation deck and Sun Engine. Tap a card and then its destination instead of dragging on mobile. Music starts only on request.

Cinema: extract the package and run python3 launch.py (Windows: py launch.py) from the extracted folder. This starts a loopback-only server for Orbit.html and opens the game. Keep it running until finished; Ctrl+C stops it. Alternatively serve Orbit.html from an HTTP(S) static site. Select Map → Cinema → Now showing. YouTube requires internet access and embedding permission. Opening the HTML directly still supports the rest of the game.

Library: Map → Library, then E to browse or aim at a book cover and press E to open it. Reading notes work offline. Original posts require internet.

The repository production build generates public/orbit.html from the same standalone source. Use /orbit.html on a Vercel preview; access follows the existing deployment protection settings.

## Space slide

Choose Map → Observation deck and walk straight into the illuminated tube at the space window. The ten-second ride steers automatically and returns through the roof. Walk forward again to replay.

## Multiplayer on Vercel

Connect Upstash Redis to the project for Preview and/or Production and redeploy. The server reads KV_REST_API_URL and KV_REST_API_TOKEN (or UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN). Never put these in the client. Use the same deployment link, open /orbit.html, choose Multiplayer and enter a display name. Anyone with access to that deployment can join. Map → Leave multiplayer keeps your local progress. Standalone files remain solo.

Each active tab sends its display name and pose to /api/orbit about six times a second. Each request runs one atomic Redis script. Eight tabs can generate about 50 requests per second; check provider usage before long sessions. Slots expire after 15 seconds without updates. Mission progress stays local.

Joining a multiplayer room requests microphone access and immediately enables proximity voice when allowed, including previously granted access. Declining does not block play. Press V or tap the mic button to mute or unmute. Muting, hiding the tab, losing the room or leaving stops capture. Voice is full volume within 2 m and fades out by 9 m. Players in range exchange temporary WebRTC connection descriptions through Redis, not recorded audio. Direct connections can expose network addresses to peers. Direct voice uses Google and Cloudflare STUN. For restricted networks, configure TURN_KEY_ID and TURN_KEY_API_TOKEN only on a protected Vercel Preview and redeploy. The room requests temporary Cloudflare TURN access after admission. Keep deployment protection on and monitor relay usage. Without configuration, voice remains direct only. Use HTTPS or localhost. Music is controlled separately. It fades to 15% of peak gain by 16 m from the orb and goes silent inside the library and cinema.

## DJ console

Select Map → DJ console, then tap the deck or press E. Start Party starts the soundtrack and colored lighting for the room. Stop Party ends both. The header music button controls only your own audio. The library and cinema stay music-free. Late joiners follow the room clock; the party ends when the room empties. Reduced motion keeps the lighting steady.

## Guided practice

Open Map → Workbench, Triage, Projects or Views → Open practice console. Each simulation has a short briefing, hands-on tasks and a recap. Triage supports 1, 2, 3 and H. Projects supports Shift P when selecting issues, and Views supports Alt/Option V to save. All actions are simulated.

## Flag Rush and the cinema exit

Use Map → Flag Rush. Tap a pad, aim and press E, or press 1, 2 or 3. Everyone in the arcade shares the same 12-second round and four-second reveal. The first guess counts. Each correct answer earns one point for that room session. Solo mode uses a local scoreboard.

Facing the cinema screen, walk down the middle aisle and turn left after the seats. Open EXIT with E or the touch prompt. Press E again to return. The floating sculpture uses the supplied portrait, projected onto a shaped mesh.
