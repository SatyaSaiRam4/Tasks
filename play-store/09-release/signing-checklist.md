# Signing checklist

Status: **MANUAL ACTION REQUIRED** (Play App Signing is set up on the first upload).

**Do not create a new upload key or change the package name.** The existing upload key is already used for APKPure builds.

| Item | Status | Notes |
|---|---|---|
| Upload keystore exists | COMPLETE | `~/memo-release-keys/memo-upload.jks` (outside the repo) |
| `keystore.properties` present and git-ignored | COMPLETE | `MyApp/android/keystore.properties`; ignored by `**/keystore.properties` |
| Keystore and passwords backed up offline (two places, e.g. encrypted USB + password manager) | **MANUAL** | Losing the upload key means asking Google for an upload key reset (days) |
| Upload key SHA-1 recorded | **MANUAL** | `cd MyApp/android && ./gradlew signingReport` (release variant) or `keytool -list -v -keystore ~/memo-release-keys/memo-upload.jks`. Record the SHA-1 in your password manager, not here |
| Play App Signing enrolled | **MANUAL** | On the first upload, accept "Google manages and protects your app signing key" |
| App signing key SHA-1 (from Play) | **MANUAL** | Play Console → Test and release → **App integrity** → App signing → "App signing key certificate" |
| Google Sign-In works for Play installs | **BLOCKED** until the above | Create an **Android** OAuth client in Google Cloud for `com.memomelo.app` with the **App signing key SHA-1** (keep the existing ones for the upload key and the debug key) (RB-07) |
| Debug key | COMPLETE | `MyApp/android/app/memo-debug.keystore` (Memo's own debug key, SHA-1 in `build.gradle` comment); for development only |

## Why Google Sign-In breaks without step 7

Play re-signs the app with Google's app signing key. Google Sign-In checks that the app's signing certificate is registered for the package. Builds from Play carry the *app signing* certificate, not your upload certificate, so it must be registered too.

## APKPure users

APKPure builds are signed with the upload key; Play builds with Google's key. Android won't update one with the other, so those users must uninstall first (their data is on the server, so nothing is lost by signing in again).
