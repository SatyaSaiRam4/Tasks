# Terms of Use

| | |
|---|---|
| Policy text (single source of truth) | [`Backend/app/modules/pages/policies/terms.md`](../../Backend/app/modules/pages/policies/terms.md) |
| Public page | `https://tasks-wvlv.onrender.com/terms` |
| Status | **IN PROGRESS.** Written and tested locally (8 Dec 2026). **Not live until the backend is deployed** (needs your approval) |
| In the app | Settings → Legal & support → Terms of use; linked under the sign-up and sign-in buttons |

Edit the text only in the source file above: the web page is rendered from it, so the two can't drift apart. Placeholders `{{contact}}` (support email) and `{{developer}}` (developer name) are filled in by the server from `SUPPORT_EMAIL` and `DEVELOPER_NAME`.

## Sections

Acceptance · Who can use Memo (age) · Your account · Reminders and alarms · WhatsApp reminders · Plans, streaks and badges · Your Vault and PIN · Your content · Public profiles · Acceptable use · Third-party services · Availability and changes · Suspension and ending your account · Disclaimer · Limits on our responsibility · Changes · Contact.

The [acceptable use](acceptable-use-policy.md) and [disclaimer](disclaimer.md) texts are sections of this page, not separate pages, so there is one place to keep them current.

## Not included on purpose (OWNER APPROVAL REQUIRED)

| Item | Why it's missing | What to decide |
|---|---|---|
| Legal entity / company name | None exists in the project; inventing one is not allowed | Use your own name or your business's registered name as `DEVELOPER_NAME` |
| Business address | Not known | Add only if you want it public or the law requires it |
| Governing law and courts | A jurisdiction can't be assumed | Usually the country/state where you live. Add a sentence after legal advice |
| Arbitration / class-action waiver | Not appropriate without legal advice | Leave out unless a lawyer recommends it |
| Age rule | **18+ (decided 8 Dec 2026)**; earlier drafted as 13+ | Must match the Play target audience decision ([children-privacy.md](children-privacy.md)) |
| Liability wording | Kept moderate ("to the extent the law allows") | Legal review recommended |

## Acceptance flow in the app

Sign-up and sign-in screens show: "By creating an account (By continuing), you agree to Memo's Terms of Use and confirm you've read the Privacy Policy," with both links. It is a notice, not a checkbox, and it is not used as consent to any particular data processing. Source: `MyApp/src/modules/auth/screens/LegalNote.tsx`.
