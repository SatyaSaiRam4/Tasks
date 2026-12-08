# Ads

Where: Play Console → **Policy and programs → App content** (menu names may differ slightly; **MANUAL VERIFICATION REQUIRED** for the current layout). Nothing here has been submitted.

| Question | Recommended answer | Confirmed? |
|---|---|---|
| Does your app contain ads? | **No, my app does not contain ads** | **CONFIRMED** |

**Evidence:** no ad SDKs in `MyApp/package.json` (no Google Mobile Ads, AdMob, Meta Audience Network, Unity Ads…); no `com.google.android.gms.permission.AD_ID` in the release merged manifest (checked 7 Dec 2026, `MyApp/android/app/build/intermediates/merged_manifest/release/`). Memo shows no third-party ads or promotions.

**Policy:** [Ads](https://support.google.com/googleplay/android-developer/answer/9857753) (verify link). Note: "contains ads" also covers house ads for other apps; Memo has none.
**Code changes:** none.
