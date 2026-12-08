# Steps 15 and 17: App signing and Google Sign-In for Play

> Play Console menus change over time. Names below were checked against Google Help on 8 Dec 2026; **MANUAL VERIFICATION REQUIRED** where your screen differs. Nothing has been submitted for you. Details: [../09-release/signing-checklist.md](../09-release/signing-checklist.md).

## Step 15 – Configure app signing

1. On the first release (any track), Play Console asks about the **app signing key**. Choose **Use Google-generated key** (Play App Signing, recommended). Your existing upload key signs the uploads.
2. **Do not** generate a new upload key or change the package name.

## Step 17 – Google Sign-In for Play-signed builds (RB-07)

1. After the first upload: Play Console → Test and release → **App integrity** → **App signing** tab.
2. Copy the **SHA-1** of the **App signing key certificate**. (Also note the Upload key certificate SHA-1.)
3. Google Cloud Console → the project that owns the web client ID in `MyApp/src/config/env.ts` → **APIs & Services → Credentials → Create credentials → OAuth client ID → Android**.
4. Package name `com.memomelo.app`, SHA-1 = the app signing key SHA-1 → Create.
5. Keep the existing Android clients (upload key, debug key). The server's `GOOGLE_CLIENT_IDS` doesn't need to change (the app's ID token audience is the **web** client ID).
6. Install from the internal testing track and test "Sign in with Google" (test case A5).
