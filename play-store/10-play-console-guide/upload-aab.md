# Steps 16 and 18: Upload the AAB and start internal testing

> Play Console menus change over time. Names below were checked against Google Help on 8 Dec 2026; **MANUAL VERIFICATION REQUIRED** where your screen differs. Nothing has been submitted for you.

1. Build a fresh AAB from the final commit: [../09-release/build-instructions.md](../09-release/build-instructions.md). Verify it (signature, version, no secrets).
2. Play Console → Test and release → Testing → **Internal testing** → **Create new release**.
3. App signing: see [app-signing.md](app-signing.md) (first upload only).
4. **Upload** `MyApp/android/app/build/outputs/bundle/release/app-release.aab`.
5. Release name `2.1 (1)`; release notes from [../09-release/release-notes.txt](../09-release/release-notes.txt).
6. **Next → Save → Start rollout to Internal testing.** Fix any errors the page shows (for example missing App content sections).
7. **Testers** tab → add your email list → copy the link → install on your phone.
8. Do [app-signing.md](app-signing.md) step 17, then run [../07-testing/internal-testing.md](../07-testing/internal-testing.md).
9. Read the **Pre-launch report** (Quality → Pre-launch report) when it's ready.
