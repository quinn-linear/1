# Publishing SLING on Google Play

SLING ships to Android as a **Trusted Web Activity (TWA)**: a small Android app that opens `https://<your-domain>/sling` full screen in Chrome, with no address bar. The game itself stays on the website, so every deploy updates the app too. You only rebuild the Android app to change its name, icon or version settings.

This repo already has what the app needs: an install manifest (`public/sling/manifest.webmanifest`), icons, offline play (`public/sling-sw.js`), a privacy policy at `/sling/privacy`, the Android ownership file at `/.well-known/assetlinks.json`, and store images in `android/store-listing/`.

## What you need

- A Google account and a card for Google Play's one-time **$25** developer fee.
- The game deployed on a **public HTTPS domain that won't change**, such as your Vercel production domain or a custom domain. Don't use a Vercel preview URL: previews change and are usually behind Vercel login. The app is tied to this domain.
- An Android phone to test on (recommended).
- For a new **personal** developer account: at least **12 testers** who keep the app installed for **14 days** in a closed test before you can publish publicly. Google sets this rule and changes it from time to time, so check the Play Console for the current numbers.

## 1. Deploy the game

Merge the SLING pull requests and deploy to production. Check these load in a normal browser:

- `https://<your-domain>/sling`
- `https://<your-domain>/sling/manifest.webmanifest`
- `https://<your-domain>/sling/privacy`

## 2. Pick a package name

This is the app's permanent ID on Google Play and **can never change** after you publish. Use reverse-domain style, all lowercase, such as `com.yourdomain.sling` or `io.yourname.sling`.

## 3. Build the Android app with PWABuilder

1. Go to [pwabuilder.com](https://www.pwabuilder.com), enter `https://<your-domain>/sling` and start.
2. Choose to package for stores, then **Android / Google Play**.
3. In the options, set:
   - **Package ID:** your package name from step 2
   - **App name** and **Launcher name:** `SLING`
   - **Version:** `1.0.0`, **version code:** `1`
   - **Start URL:** `/sling`
   - **Display mode:** Standalone (or Fullscreen to hide the phone's status bar)
   - **Signing key:** create a new one
4. Download the zip. It contains:
   - an `.aab` file: this is what you upload to Google Play
   - an `.apk` file: install this on your own phone to test
   - your signing key (`.keystore`) and a text file with its passwords
   - an `assetlinks.json` file with your key's SHA-256 fingerprint
5. **Back up the signing key and its passwords** somewhere safe, like a password manager. You need them to publish every update.

## 4. Connect the app to the website

Android only hides the address bar if the site says the app belongs to it. In your Vercel project's **Settings → Environment Variables**, add for Production:

- `ANDROID_PACKAGE_NAME`: your package name
- `ANDROID_SHA256_FINGERPRINTS`: the `sha256_cert_fingerprints` value from PWABuilder's `assetlinks.json` (the long `AB:CD:…` string)

Redeploy, then open `https://<your-domain>/.well-known/assetlinks.json`. It should show your package name and fingerprint. Before these are set, it shows `[]`.

## 5. Test on your phone

Copy the `.apk` to your Android phone and open it. You may need to allow installing apps from your browser or file manager. Check that:

- it opens with **no address bar** (if you see one, step 4 isn't live yet)
- tapping flings, vibration and sound work, and the Buzz and Sound toggles stick
- Retry and Share work
- after one launch, it still opens in airplane mode

## 6. Create your Google Play developer account

Go to [play.google.com/console](https://play.google.com/console), sign up, pay the fee and verify your identity. Choose **Personal** unless you're publishing as a registered business. Verification can take a few days.

## 7. Create the app

In the Play Console, choose **Create app**:

- **App name:** SLING
- **Default language:** English
- **App or game:** Game
- **Free or paid:** Free

## 8. Fill in App content

Under **Policy → App content**, complete each item:

- **Privacy policy:** `https://<your-domain>/sling/privacy`
- **Ads:** No, the app doesn't contain ads
- **App access:** All functionality is available without special access
- **Content rating:** fill in the questionnaire. SLING has no violence, user chat, gambling, purchases or personal data, so answer No to those questions.
- **Target audience:** pick the age groups you want. Including under-13s adds Google's extra Families policy requirements.
- **Data safety:** the app does **not** collect or share user data. Scores and settings stay on the device.
- Answer **No** for news, government, financial and health features.

## 9. Set up the store listing

Under **Grow users → Store presence → Main store listing**:

- **App icon:** `android/store-listing/app-icon-512.png`
- **Feature graphic:** `android/store-listing/feature-graphic-1024x500.png`
- **Phone screenshots:** `android/store-listing/screenshot-1-title.png`, `screenshot-2-play.png`, `screenshot-3-result.png`
- **Category:** Games → Casual (or Arcade)
- **Contact email:** an email you check
- **Short description** (80 characters max):

  > One tap, one orbit. Fling from planet to planet in a new sky every day.

- **Full description:**

  > SLING is a one-tap orbit game. You circle a planet; tap to let go and you fly straight off along your orbit. Cross the next planet's dotted ring and it catches you. Wait too long and your orbit decays into the surface.
  >
  > Everyone gets the same sky each day, so you can compare scores with friends. Runs take seconds and you can retry instantly.
  >
  > • One tap to play, no tutorial needed
  > • A new daily course for everyone, every day
  > • Bullseyes and stars for show-offs
  > • Vibration and sound you can switch off
  > • Share your result as text or a postcard image
  > • Works offline after the first launch
  > • No ads, no accounts, no tracking

## 10. Upload the app and add Google's signing key

1. Under **Test and release → Testing → Closed testing**, create a track and a new release.
2. Accept **Play App Signing** when asked, upload the `.aab`, and add release notes such as “First release.”
3. Then go to **Test and release → App integrity → App signing**. Copy the **SHA-256 fingerprint of the app signing key certificate**.
4. Add it to `ANDROID_SHA256_FINGERPRINTS` in Vercel, after your own key's fingerprint and separated by a comma, then redeploy.

Google re-signs the app with its own key, so **skipping this step makes the Play Store version show an address bar** even though your `.apk` didn't.

## 11. Run the closed test

1. In the closed testing track, add testers by email (a Google Group or email list) and roll out the release.
2. Send testers the opt-in link from the Play Console. They join, then install SLING from the Play Store.
3. Keep at least 12 testers opted in for 14 days in a row. Their feedback goes to you privately.

## 12. Publish

1. When the Play Console says you're eligible, choose **Apply for production** and answer the questions about your test.
2. Once approved, create a **Production** release with your `.aab` (or a newer build) and roll it out.
3. Google reviews it. That can take from a few hours to several days.

## Later updates

- **Game changes** (gameplay, art, fixes): just deploy the website. The app picks them up automatically.
- **App changes** (name, icon, package settings, display mode, or a new Android target version Google asks for): rebuild with PWABuilder using the **same signing key**, raise the version code by 1, and upload a new release.

## Troubleshooting

- **Address bar visible:** `/.well-known/assetlinks.json` is missing the right package name or fingerprint. Check both your key and Google's app signing key are listed.
- **Play rejects the target API level:** rebuild with the latest PWABuilder, which targets current Android versions.
- **Opens in a browser tab on some phones:** TWAs need Chrome or another supporting browser on the device.
