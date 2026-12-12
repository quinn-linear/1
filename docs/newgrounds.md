# Publishing Sling on Newgrounds

Newgrounds hosts HTML5 games for free, so Sling can be played on the web without your own server. You upload one zip with an `index.html` inside; the build below makes it.

## 1. Build the upload

```bash
npm install
npm run build:sling-html
```

This writes `dist/sling-newgrounds.zip` (and `dist/sling/index.html`, the same game as a single file you can open from disk). Everything, including fonts, is inside that one file.

Shared results have no link in this first build, because the game's Newgrounds address doesn't exist yet. You add it in step 5.

## 2. Create the project

1. Sign in at [newgrounds.com](https://www.newgrounds.com) (accounts are free).
2. Open the **Project System** from the upload menu and choose **Create a new project → Game**.
3. Title: **Sling**. Short description: *One tap, one orbit. Fling from planet to planet in a new sky every day.*

## 3. Upload the game

In the project's **Files** step:

- Upload `dist/sling-newgrounds.zip` as an **HTML5 / zip** submission.
- **Dimensions:** 540 × 900 (portrait). The game scales to any size, so another portrait size works too.
- Turn on **Allow fullscreen** and mark the game as **mobile friendly** / touch-ready.
- Leave scrolling off.

Use **Preview** to play it in the Newgrounds frame before publishing.

## 4. Fill in the listing and publish

- **Icon / thumbnail:** `public/sling/icons/icon-512.png` (crop to the sizes Newgrounds asks for).
- **Genre:** Skill or Action; **Tags:** one-button, daily, orbit, space, minimal.
- **Rating:** E (everyone). There is no violence, chat or personal data.
- Write a few lines on how to play (tap or Space to fling, land inside the dashed rings, don't wait too long), then **Publish**. New games go through Newgrounds' community judgement before they're permanently listed.

## 5. Add the share link

Once published, copy the game's address (it looks like `https://www.newgrounds.com/portal/view/123456`) and rebuild with it:

```bash
SLING_SHARE_URL=https://www.newgrounds.com/portal/view/123456 npm run build:sling-html
```

Upload the new zip as an update to the same project. Shared results and postcards now point people to the game.

## What works differently on Newgrounds

The game runs in a frame hosted on Newgrounds' upload server, which browsers treat as a separate site:

- **Scores and settings** are saved per browser, separately from any other copy of Sling.
- **Vibration** usually doesn't work inside the frame in Chrome. It does work in the Android app and on your own site.
- **The share sheet** may be blocked in the frame. If so, the Share button copies the text instead, and if copying is blocked too, the game shows the text to copy by hand. *Save postcard* and *Post on X* still work.
- **Keyboard:** players click the game once to give it focus before Space works.
