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

## Lights Out (multiplayer)

Use the same preview URL on 3–10 devices. Choose Multiplayer → Join room, then Map → Lights Out. Press E at the red switch to open the lobby. Everyone else presses E nearby to opt in. Other visitors can watch with normal lighting.

The seeker waits at the central airlock during Hide. During Seek, look at a nearby hider continuously with the flashlight to catch them. Click or press F to toggle the light. Tap the action button on touch screens. L leaves the game; R starts another lobby after results. Movement, light, range and phase settings live in lights-out.json. When changing station geometry, update the server cover boxes in src/lib/orbit-beam.ts as well.

## Multiplayer on Vercel

Connect Upstash Redis to the project for Preview and/or Production and redeploy. The server reads KV_REST_API_URL and KV_REST_API_TOKEN (or UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN). Never put these in the client. Use the same deployment link, open /orbit.html, choose Multiplayer and enter a display name. Anyone with access to that deployment can join. Map → Leave multiplayer keeps your local progress. Standalone files remain solo.

Each active tab sends its display name and pose to /api/orbit about six times a second. Each request runs one atomic Redis script, plus a revision-checked write when Lights Out changes. Ten tabs can generate about 60 requests per second; check provider usage before long sessions. Slots expire after 15 seconds without updates. Mission progress stays local.

Joining a multiplayer room requests microphone access and immediately enables proximity voice when allowed, including previously granted access. Declining does not block play. Press V or tap the mic button to mute or unmute. Muting, hiding the tab, losing the room or leaving stops capture. Voice is full volume within 2 m and fades out by 9 m. Players in range exchange temporary WebRTC connection descriptions through Redis, not recorded audio. Direct connections can expose network addresses to peers. Direct voice uses Google and Cloudflare STUN. For restricted networks, configure TURN_KEY_ID and TURN_KEY_API_TOKEN only on a protected Vercel Preview and redeploy. The room requests temporary Cloudflare TURN access after admission. Keep deployment protection on and monitor relay usage. Without configuration, voice remains direct only. Use HTTPS or localhost. Music is controlled separately. It fades to 15% of peak gain by 16 m from the orb and goes silent inside the library and cinema.

## Live screen sharing

Join multiplayer on the same deployment, open Map → Cinema, stop any film and press E → Share a tab or window. Choose Share video only or Share with tab audio. **Everyone in the cinema can watch from any seat, including people who enter later.** A live share stays on even when you are alone. Use a trusted room and hide private information before sharing.

Preview privately stays on your device. To go live from a preview, press E → Share with everyone in the cinema. If you started in solo mode, join multiplayer from the cinema first. Private previews are video-only.

For sound, choose a browser tab and enable tab audio in the picker. Viewers can mute locally. The microphone still fades out at 9 m. Leaving the cinema stops receiving the share. As presenter, press X, use the browser’s Stop sharing control or leave the cinema to end it for everyone. Desktop capture requires HTTPS or localhost.

## DJ console

Select Map → DJ console, then tap the deck or press E. Start Party starts the soundtrack and colored lighting for the room. Stop Party ends both. The header music button controls only your own audio. The library and cinema stay music-free. Late joiners follow the room clock; the party ends when the room empties. Reduced motion keeps the lighting steady.

## Guided practice

Open Map → Workbench, Triage, Projects or Views → Open practice console. Each simulation has a short briefing, hands-on tasks and a recap. Triage supports 1, 2, 3 and H. Projects supports Shift P when selecting issues, and Views supports Alt/Option V to save. All actions are simulated.

## Flag Rush and the cinema exit

Use Map → Flag Rush. Tap a pad, aim and press E, or press 1, 2 or 3. Everyone in the arcade shares the same 12-second round and four-second reveal. The first guess counts. Each correct answer earns one point for that room session. Solo mode uses a local scoreboard.

Facing the cinema screen, walk down the middle aisle and turn left after the seats. Open EXIT with E or the touch prompt. Press E again to return. The floating sculpture uses the supplied portrait, projected onto a shaped mesh.
