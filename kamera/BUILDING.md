Building an APK with EAS (Expo Application Services)

This file explains how to create a downloadable Android APK for the `kamera` app.

Prerequisites
- Node.js and npm
- `eas-cli` (install with `npm install -g eas-cli`)
- An Expo account (`eas login`)

Steps

1. Confirm `expo` and `app.json` settings

- Open `kamera/app.json` and set `expo.android.package` to your unique package id (e.g. `com.yourcompany.moodcamera`).

2. Install dependencies

```bash
cd kamera
npm install
```

3. Login to EAS and configure

```bash
eas login
eas build:configure
```

4. Start the build (production APK)

```bash
eas build -p android --profile production
```

5. Download the APK

- After the build finishes, EAS will show a URL where you can download the `.apk` file and install it on your device.

Troubleshooting Gradle build errors

Error: "compileSdkVersion is not specified"
- Solution: Add `compileSdkVersion` and `targetSdkVersion` to `app.json` under `expo.android`. Example:

```json
"android": {
  "package": "com.yourcompany.moodcamera",
  "compileSdkVersion": 33,
  "targetSdkVersion": 33
}
```

Error: "Could not set unknown property 'classifier' for task ':expo-file-system:androidSourcesJar'"
- Cause: Version mismatch between `expo-file-system` and Expo SDK.
- Solution:
  1. Reinstall Expo packages for SDK 49:

```bash
cd kamera
npx expo install expo-file-system@~15.0.0 expo-camera@~14.0.0
```

  2. If error persists, clean and rebuild:

```bash
rm -rf node_modules package-lock.json yarn.lock
npm install
eas build -p android --profile production
```

Error: "Helpers are not supported by the default hub" (Babel/Metro bundler error)
- Cause: Missing or misconfigured `babel.config.js`.
- Solution: Ensure `babel.config.js` exists in the `kamera` folder with:

```javascript
module.exports = function(api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
  };
};
```

  Then clean and rebuild:

```bash
cd kamera
rm -rf node_modules package-lock.json
npm install
eas build -p android --profile production
```

Local prebuild testing (optional)
- To catch native errors before EAS:

```bash
cd kamera
npm install
npx expo prebuild --clean
```

Notes
- If you need to include native modules not available in the managed Expo runtime, run `expo prebuild` to generate native projects, then build with EAS.
