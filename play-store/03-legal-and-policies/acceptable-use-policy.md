# Acceptable Use Policy

| | |
|---|---|
| Policy text | Section "Acceptable use" of [`Backend/app/modules/pages/policies/terms.md`](../../Backend/app/modules/pages/policies/terms.md), plus [community-guidelines.md](community-guidelines.md) |
| Public page | `https://tasks-wvlv.onrender.com/terms#acceptable-use` |
| Status | **IN PROGRESS.** Written; live after deployment |

A separate page isn't needed: Memo's acceptable-use rules are short and belong with the terms that users accept. The community guidelines add the detail for public profiles and WhatsApp.

## Rules covered

Unlawful use · harassment, threats, impersonation · sexual, violent, hateful or infringing profile names and photos · WhatsApp messages without consent and spam · sharing other people's private information · getting into other accounts, scanning or attacking servers · copying, reselling, overloading, automated abuse.

## Enforcement available today

| Action | Available? |
|---|---|
| Rate limits on sign-in, codes, searches and WhatsApp requests | Yes (`Backend/app/core/rate_limit.py`) |
| WhatsApp consent gate (YES before any reminder, STOP at any time, 3 asks a day) | Yes |
| Suspend (disable) and re-enable an account | Yes (`/api/v1/admin/users/{id}/disable`, `/enable`) |
| Remove a profile photo or turn off a public profile for someone else | **No dedicated admin tool** (database change only) |
| Turn off WhatsApp for one account | **No dedicated tool** |

Missing tools are listed in [../RELEASE_BLOCKERS.md](../RELEASE_BLOCKERS.md) RB-10.
