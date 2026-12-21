# Push notifications (FCM)

How it works: the phone registers its Firebase token with the gateway (`POST /api/v1/push/register`).
When the gateway sees an incoming `new_message` event it sends a push to the chat's assignees and
admins/supervisors. While the app is open, a banner slides in instead (`InAppBanner`).

Until the files below exist the app builds and runs normally, just without push.

## 1. Firebase project (one time)
1. console.firebase.google.com → create a project → add an **Android app** with package `com.alidcoded.sacmobile`.
   Download `google-services.json` into `sac-mobile/`.
2. (iOS) add an **iOS app** with your bundle id, download `GoogleService-Info.plist` into `sac-mobile/`.
   Upload an **APNs Auth Key** (Apple Developer → Keys) under Project settings → Cloud Messaging.
3. Project settings → Service accounts → **Generate new private key**. Keep this JSON secret.

## 2. Gateway
Set one of these where the gateway runs, then restart it:
- `FIREBASE_SERVICE_ACCOUNT_JSON` = the whole JSON, or
- `FIREBASE_SERVICE_ACCOUNT_FILE` = path to the JSON file.

The log shows `[Push] Firebase Cloud Messaging ready` when it works.

## 3. App
Rebuild so the Firebase files are picked up (`app.config.js` adds the plugins when they exist):

    npx expo prebuild -p android --clean
    cd android && ./gradlew assembleRelease

(`--clean` regenerates `android/`; re-apply your `android/gradle.properties` tweaks afterwards.)
iOS: `npx expo prebuild -p ios`, then build with Xcode or EAS (needs the Apple account and push capability).

## Building for iOS (on a Mac)

```
git pull
npm install
npx expo prebuild -p ios --clean
cd ios && pod install && cd ..
npx expo run:ios --device        # or open ios/*.xcworkspace in Xcode
```

- Needs full Xcode and an Apple Developer account; in Xcode set Signing & Capabilities → Team. Bundle ID `com.alidcoded.sacmobile` (must match `GoogleService-Info.plist`).
- Push: enable the **Push Notifications** capability (the plugin adds the entitlement) and upload the APNs Auth Key in Firebase → Cloud Messaging. Push does not work on the simulator.
- `ios/` and `android/` are generated and gitignored; do not commit them.
