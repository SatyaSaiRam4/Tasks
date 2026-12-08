# Financial features

Where: Play Console → **Policy and programs → App content** (menu names may differ slightly; **MANUAL VERIFICATION REQUIRED** for the current layout). Nothing here has been submitted.

| Question | Recommended answer | Confirmed? |
|---|---|---|
| Does your app provide financial features? | **My app doesn't provide any financial features** | **CONFIRMED for this build** |

**Why:** streak money rewards (wallet payouts to a mobile number) are switched off (`REWARDS_ENABLED = false` in the app and on the server, which rejects payouts with 409), and buying WhatsApp plans is hidden (`PLAN_PURCHASE_ENABLED = false`). Neither is a financial service such as banking, loans, payments for others or investing.

**Do not answer "No" just because the UI hides something:** here the server also refuses rewards. Purchases, however, are only hidden in the app; the Razorpay SDK is still in the build (RB-15).

**If rewards or purchases are turned on later:** paid digital features must use **Google Play Billing** ([Payments policy](https://support.google.com/googleplay/android-developer/answer/9858738), verify link), the Data safety form needs "Financial info / Purchase history", and cash rewards may need a review of Play's real-money and rewards rules. Update this file first.

**Sources:** `MyApp/src/config/env.ts`, `Backend/app/core/config.py` (`REWARDS_ENABLED`), `Backend/app/modules/wallet/service.py`.
**Code changes:** none (optional removal of the Razorpay SDK: RB-15).
