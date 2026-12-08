# Account deletion (Data safety → Data deletion)

Where: Play Console → **Policy and programs → App content** (menu names may differ slightly; **MANUAL VERIFICATION REQUIRED** for the current layout). Nothing here has been submitted. → Data safety.

| Question | Recommended answer | Confirmed? |
|---|---|---|
| Does your app allow users to create an account? | **Yes** | CONFIRMED |
| Delete account URL | `https://tasks-wvlv.onrender.com/account/delete` | **CONFIRMED** (live) |
| Do you provide a way for users to request that some or all of their data is deleted, without deleting their account? | **Yes**: users can delete plans, tasks, reminders, Vault notes, photo and profile data in the app at any time | CONFIRMED |

**Explanation:** Google requires an in-app deletion path **and** a web link that works without the app ([Play Help](https://support.google.com/googleplay/android-developer/answer/13327111)). Both exist. Details, retention and kept records: [../03-legal-and-policies/account-deletion-policy.md](../03-legal-and-policies/account-deletion-policy.md).

**Sources:** `MyApp/src/modules/settings/screens/DeleteAccountScreen.tsx`, `Backend/app/modules/auth/service.py` (`delete_account`), `Backend/tests/test_account_deletion.py`.
**Code changes:** none (new page text goes live with the next deployment).
