# Internal testing

Status: **MISSING** (not started). Internal testing is the fastest track: up to 100 testers, no review wait in most cases, and it's where you get the Play signing key for Google Sign-In.

## Steps

1. Play Console → **Test and release → Testing → Internal testing → Create new release**.
2. Use **Play App Signing** when asked (Google keeps the app signing key; you keep your upload key). See [../10-play-console-guide/app-signing.md](../10-play-console-guide/app-signing.md).
3. Upload `app-release.aab` **built after the latest code changes** ([../09-release/build-instructions.md](../09-release/build-instructions.md)). The AAB from 7 Dec 2026 doesn't include the new legal links.
4. Release name `2.1 (1)`, notes from [../09-release/release-notes.txt](../09-release/release-notes.txt).
5. **Testers** tab: create an email list with your own Google account(s). Copy the opt-in link.
6. On your phone: open the opt-in link → accept → install from Play.
7. Then do [../10-play-console-guide/app-signing.md](../10-play-console-guide/app-signing.md) step "Google Sign-In for Play-signed builds" (RB-07) and test Google sign-in again.

## Must pass before closed testing

- [ ] Installs from Play; opens; sign in with email works
- [ ] Google sign-in works on the Play-installed build (RB-07)
- [ ] Reminder notification and "Ring like an alarm" on a locked phone
- [ ] Vault PIN, notes, photo, voice note
- [ ] Settings → Legal & support links open the right pages (after backend deployment)
- [ ] Account deletion works (use a throwaway account)
- [ ] Play Console → **Pre-launch report**: no crashes, no security warnings you can't explain

Record results in [test-feedback.md](test-feedback.md). Don't fill in results that weren't actually observed.
