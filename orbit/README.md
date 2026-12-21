# Orbit

Run npm ci and npm run build here, then open Orbit.html in a WebGL 2 desktop browser. Share the generated file directly. No server, workspace credentials, or network connection required. The bundled Three.js license is included in the file.

WASD moves, Shift boosts, Space jumps, move the mouse or use arrow keys to look (Esc releases the cursor; click the scene to recenter. Menus release the cursor automatically), E interacts and M opens station selection. Missions are independent simulations of the Aurora launch. Complete all eight to unlock the final check. Only your best score is stored locally.

On touch screens, steer with the left stick, drag to look and tap ↑ to jump. The map links to the central orb, observation deck and Sun Engine. Tap a card and then its destination instead of dragging on mobile. Music starts only on request.

Cinema: Map → Cinema → E opens the programme. Choose a film and walk or look around while it plays on Screen 01. Press E again for sound and playback controls. Films start with sound for everyone in the cinema. If your browser blocks autoplay with sound, press E → Listen on this device. Muting affects only you. On the same multiplayer deployment, anyone in the cinema can choose, pause, resume or stop the shared film. Entering late follows the room clock. Leaving the cinema stops playback on your device, not for other viewers. Individual buffering, ads and browser playback restrictions can affect timing.

YouTube requires internet and HTTP(S). For the standalone game, run python3 launch.py (Windows: py launch.py) and keep it running, or serve Orbit.html from a static site. Local videos play on the same screen in solo mode only and never leave your device.

Library: Map → Library, then E to browse or aim at a book cover and press E to open it. Reading notes work offline. Original posts require internet.

The repository production build generates public/orbit.html from the same standalone source. Use /orbit.html on a Vercel preview; access follows the existing deployment protection settings.

## Space slide

Choose Map → Observation deck and walk straight into the illuminated tube at the space window. The ten-second ride steers automatically and returns through the roof. Walk forward again to replay.

The main rooms have a soft ventilation hum when music is off. The slide has its own stereo effects, even with music playing. Use Map → Mute ambience & slide sounds to silence both locally without affecting music or voice. In the standalone game, Enter quietly starts with these sounds off.

## Multiplayer on Vercel

Connect Upstash Redis to the project for Preview and/or Production and redeploy. The server reads KV_REST_API_URL and KV_REST_API_TOKEN (or UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN). Never put these in the client. Use the same deployment link, open /orbit.html, choose Multiplayer and enter a display name. Anyone with access to that deployment can join. Map → Leave multiplayer keeps your local progress. Standalone files remain solo.

Each active tab sends its display name and pose to /api/orbit about six times a second. Each request runs one atomic Redis script. Eight tabs can generate about 50 requests per second; check provider usage before long sessions. Slots expire after 15 seconds without updates. Mission progress stays local.

Joining a multiplayer room requests microphone access and immediately enables proximity voice when allowed, including previously granted access. Declining does not block play. Press V or tap the mic button to mute or unmute. Muting, hiding the tab, losing the room or leaving stops capture. Voice is full volume within 2 m and fades out by 9 m. Players in range exchange temporary WebRTC connection descriptions through Redis, not recorded audio. Direct connections can expose network addresses to peers. Direct voice uses Google and Cloudflare STUN. For restricted networks, configure TURN_KEY_ID and TURN_KEY_API_TOKEN only on a protected Vercel Preview and redeploy. The room requests temporary Cloudflare TURN access after admission. Keep deployment protection on and monitor relay usage. Without configuration, voice remains direct only. Use HTTPS or localhost. Music is controlled separately. It fades to 15% of peak gain by 16 m from the orb and goes silent inside the library and cinema.

## Live screen sharing

Join multiplayer on the same deployment, open Map → Cinema and stand within 9 m of each other. Stop any film, press E, then choose Share a tab or window. Check the names and seat numbers before choosing a source. Use a trusted, access-controlled room for work: display names are not verified. Choose only the intended tab, hide private information and turn off notifications.

To test alone, choose Map → Cinema → E → Preview a tab or window (Share a tab or window in multiplayer) → Preview privately. The preview stays private until you explicitly share it. If you started solo on a hosted game, press E → Join multiplayer to stay in the cinema with your preview.

Sharing uses the existing WebRTC connections, not a broadcast or an upload. Choose Share with tab audio, then select a browser tab and check the browser’s audio option. If the source or browser does not offer sound, the share stays video-only. The presenter hears the original tab, not an echo. Viewers can mute locally. The nearby mic is separate. Press X, use the browser’s Stop sharing control or leave the cinema to stop. For a late arrival, open the same multiplayer link on both devices and go to Map → Cinema. Stand within 9 m. On the presenting device, press E → Share with the viewer’s name and seat. Refresh viewers if the menu was already open. You can add a viewer to a running share or private preview without picking the screen again. Private previews are video-only. Leaving or moving out of range removes access. Desktop screen capture requires HTTPS or localhost. The browser may mute your mic when Orbit is in a background tab; keep it visible side by side for voice.

## DJ console

Select Map → DJ console, then tap the deck or press E. Start Party starts the soundtrack and colored lighting for the room. Stop Party ends both. The header music button controls only your own audio. The library and cinema stay music-free. Late joiners follow the room clock; the party ends when the room empties. Reduced motion keeps the lighting steady.

## Guided practice

Open Map → Workbench, Triage, Projects or Views → Open practice console. Each simulation has a short briefing, hands-on tasks and a recap. Triage supports 1, 2, 3 and H. Projects supports Shift P when selecting issues, and Views supports Alt/Option V to save. All actions are simulated.

## Flag Rush and the cinema exit

Use Map → Flag Rush. Tap a pad, aim and press E, or press 1, 2 or 3. Everyone in the arcade shares the same 12-second round and four-second reveal. The first guess counts. Each correct answer earns one point for that room session. Solo mode uses a local scoreboard.

Facing the cinema screen, walk down the middle aisle and turn left after the seats. Open EXIT with E or the touch prompt. Press E again to return. The floating sculpture uses the supplied portrait, projected onto a shaped mesh.
