# Children's privacy and target audience

| | |
|---|---|
| Policy text | Section "Children" of [`privacy.md`](../../Backend/app/modules/pages/policies/privacy.md); "Who can use Memo" in [`terms.md`](../../Backend/app/modules/pages/policies/terms.md) |
| Status | **OWNER APPROVAL REQUIRED** (target audience decision) |

## Current position in the drafts

- **Decided 8 Dec 2026: 18 and over only (option B).** The policies and the sign-up notice now say 18+; the lines below record the earlier drafts.
- Privacy policy (earlier draft): "Memo is not directed at children under 13, and we do not knowingly collect their data."
- Terms: 13 or older; under 18 (or the local age of majority) only with a parent's or guardian's permission.
- There is **no age gate** in the app (no date-of-birth question).

## Facts about the app that matter

| Fact | Effect |
|---|---|
| Friendly mascot (Melo), streaks, badges | Google may ask whether the app "unintentionally appeals to children". Answer honestly; the listing doesn't target kids |
| Public profiles (name, photo) visible to other users by User ID | A social feature; including younger teens raises the bar for safety (reporting, blocking) |
| WhatsApp messages to other people's numbers | Contact with third parties |
| No ads, no analytics, no location tracking | Fewer issues for any age |

## Options

| Option | Play target audience | Consequences |
|---|---|---|
| **A. 13 and over** (current drafts) | 13–15, 16–17, 18+ | No Families policy (that applies when children under 13 are targeted). Google expects appropriate safeguards for teens. **India's DPDP Act** treats under-18s as children and requires verifiable parental consent before processing their data; if you or your users are in India, this needs legal advice and probably a consent step for under-18s |
| **B. 18 and over** | 18+ only | Simplest legally; change the terms to "18 or older" and the privacy policy's children section to "not directed at anyone under 18" |
| C. Include under 13 | — | Not recommended: Families policy, teacher-approved rules, stricter SDK rules, COPPA-style obligations. Memo isn't designed for this |

**Recommendation:** choose **B (18+)** unless reaching teenagers matters to you. It's the safest and requires only a two-line text change. If you choose B, tell me and I'll update `terms.md` and `privacy.md` together (one commit).

Whatever you choose, the Play target audience answer, the terms and the privacy policy must say the same thing. **Do not pick age groups only to avoid requirements:** pick the audience you actually intend.

References: [Families policy](https://support.google.com/googleplay/android-developer/answer/9893335) (verify link), [Target audience and content](https://support.google.com/googleplay/android-developer/answer/9867159) (verify link).
