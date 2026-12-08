# App access

Where: Play Console → **Policy and programs → App content** (menu names may differ slightly; **MANUAL VERIFICATION REQUIRED** for the current layout). Nothing here has been submitted.

| Question | Recommended answer | Confirmed? |
|---|---|---|
| Is all or some functionality restricted? | **All or some functionality is restricted** | CONFIRMED (everything is behind sign-in) |
| Instructions (name) | `Memo reviewer account` | — |
| Username | The reviewer email you create. **Enter it only in Play Console** | PROVISIONAL (account not created) |
| Password | Its password. **Enter it only in Play Console** | PROVISIONAL |
| Other information | Text below | PROVISIONAL |

**Other information (paste, then fill in the PIN):**

```
Sign in with email and password on the first screen ("Sign in"). The account is already verified, so no email code is needed.
Vault: open the Vault tab and enter the PIN <VAULT PIN>.
The account contains sample plans, reminders and Vault notes.
To see an alarm-style reminder: Reminders > + > set a time 2 minutes ahead > turn on "Ring like an alarm" > Save, then lock the phone.
WhatsApp reminders are optional and need the receiving number's owner to reply YES on WhatsApp; they are not needed to review the app.
Google Sign-In is also available but not needed.
```

**Why:** sign-up needs a 6-digit email code, which a reviewer can't receive for your address. A ready, verified account avoids this. No login bypass is added to the app.

**Sources:** `Backend/app/modules/auth/router.py` (verify-email), `Backend/app/modules/vault/router.py`.
**Manual steps:** create the account and data ([../06-reviewer-access/reviewer-account-setup.md](../06-reviewer-access/reviewer-account-setup.md)); keep the password out of Git.
**Code changes:** none.
