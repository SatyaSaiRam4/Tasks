# Build instructions (release AAB)

Status: **IN PROGRESS.** The build works (last AAB: 7 Dec 2026, 75.5 MB, all 4 ABIs). **Rebuild before uploading**: that AAB predates the legal links added on 8 Dec.

## Requirements

- JDK as used by the project (Gradle 9.4.1, AGP 9.2.1, Kotlin 2.2.10, NDK 27.1, build tools 37)
- `MyApp/android/keystore.properties` (git-ignored) pointing at the upload keystore `~/memo-release-keys/memo-upload.jks`. Both stay out of Git
- `node_modules` installed (`cd MyApp && npm ci`)

## Build

```bash
cd MyApp
npm ci                      # only if dependencies changed
npx tsc --noEmit && npx jest
cd android
./gradlew clean bundleRelease
```

Output: `MyApp/android/app/build/outputs/bundle/release/app-release.aab` (about 7 minutes).

If `keystore.properties` is missing, the AAB comes out **unsigned** and Play rejects it; it never falls back to the debug key.

## Verify the artifact

```bash
AAB=MyApp/android/app/build/outputs/bundle/release/app-release.aab
ls -la $AAB
# signed by the upload key (prints the certificate; compare SHA-1 with signing-checklist.md)
keytool -printcert -jarfile $AAB | grep -E 'SHA1|Owner'
# version and package
unzip -p $AAB base/manifest/AndroidManifest.xml | strings | grep -E 'com.memomelo.app|2\.1' | head
# no secrets packed in
unzip -l $AAB | grep -Ei '\.env|keystore|\.jks|secret' || echo "clean"
# permissions (from the merged manifest of the same build)
grep -o 'uses-permission[^>]*name="[^"]*"' app/build/intermediates/merged_manifest/release/processReleaseMainManifest/AndroidManifest.xml | sort -u
```

Optional: 16 KB check on an APK built from the same sources (`./gradlew assembleRelease`, then `zipalign -c -P 16 -v 4 app-release.apk`); passed on 7 Dec 2026.

## Before every new upload

1. Raise `versionCode` by 1 in `MyApp/android/app/build.gradle` (and `versionName` when users should see a new version). See [version-history.md](version-history.md).
2. Update the version text in Settings (`MyApp/src/modules/settings/screens/SettingsScreen.tsx`, "Version 2.1") if `versionName` changed.
3. Build, verify, then copy the AAB to [artifacts/](artifacts/) **(git-ignored)** or your own backup folder.

Never commit AAB/APK files, keystores, `keystore.properties` or passwords.
