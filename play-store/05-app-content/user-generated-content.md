# User-generated content (UGC)

Where: Play Console → **Policy and programs → App content** (layout may differ; **MANUAL VERIFICATION REQUIRED**). Nothing has been submitted. There is no separate UGC form today; UGC is assessed through the content rating answers and app review.

| Question | Answer | Confirmed? |
|---|---|---|
| Does Memo host content made by users that other users can see? | **Yes, limited:** a public profile's display name and optional photo (plus streak numbers and badges) are visible to other signed-in users who enter the exact User ID | CONFIRMED |
| Can users message or comment on each other? | **No** in-app chat, comments or feeds | CONFIRMED |
| In-app reporting of users/content | **Missing** | CONFIRMED (gap) |
| In-app blocking | **Missing** | CONFIRMED (gap) |
| Moderation tools | Admin can disable/enable accounts (`/api/v1/admin/users/{id}/disable`); no per-profile photo removal tool | CONFIRMED |
| Terms with UGC rules | Yes (terms "Acceptable use", community guidelines), live after deployment | IN PROGRESS |

**Policy:** [User Generated Content](https://support.google.com/googleplay/android-developer/answer/9876937) asks UGC apps for terms that forbid objectionable content, an **in-app** way to report objectionable content and users, blocking where users interact, and timely moderation.

**Assessment:** the exposure is small (profiles are off by default, not listed or searchable by name, and can only be opened by exact User ID), but names and photos *are* user content visible to others, and Memo has no in-app report. A reviewer could treat that as non-compliant. **OWNER DECISION** (RB-10):

| Option | Work | Risk |
|---|---|---|
| A. Add **Report profile** (reason + optional note, sent to an admin list) and **Block** (blocked user can't open your profile) on the profile screen | Backend table and 2–3 endpoints, admin list, 2 buttons. About a day | Lowest |
| B. Make public profiles show streaks and initials only (no free-text name or photo) | Small | Low, but changes a feature |
| C. Keep as is; reports by email (as written in the community guidelines) | None | Possible rejection |

**Code changes:** required for A or B (not made; needs your approval).
