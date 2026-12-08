# Advertising ID

Where: Play Console → **Policy and programs → App content** (menu names may differ slightly; **MANUAL VERIFICATION REQUIRED** for the current layout). Nothing here has been submitted.

| Question | Recommended answer | Confirmed? |
|---|---|---|
| Does your app use advertising ID? | **No** | **CONFIRMED** |

**Evidence:** the release merged manifest (built 7 Dec 2026) has no `com.google.android.gms.permission.AD_ID`. No ads or analytics SDKs. Apps targeting API 33+ must declare `AD_ID` to read the ID, so without it the ID can't be read.

**Re-check after every dependency change:** `grep AD_ID MyApp/android/app/build/intermediates/merged_manifest/release/processReleaseMainManifest/AndroidManifest.xml` must print nothing.
**Code changes:** none.
