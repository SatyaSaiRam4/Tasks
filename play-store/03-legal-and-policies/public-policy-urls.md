# Public policy URLs

All pages are served by the backend (`Backend/app/modules/pages/router.py`), need no sign-in, use HTTPS, work on phones and in dark mode, and link to each other in a footer menu. Texts come from `Backend/app/modules/pages/policies/*.md`.

Base URL (primary server): `https://memo-3d4p.onrender.com`. The second server, `https://tasks-singapore.onrender.com`, serves the same pages. Use the primary one in Play Console.

| Page | URL | Live today? | Play Console field |
|---|---|---|---|
| Privacy policy | https://memo-3d4p.onrender.com/privacy | Yes (old text; new text after deployment) | App content → Privacy policy; Store settings |
| Account deletion | https://memo-3d4p.onrender.com/account/delete | Yes (old text; new text after deployment) | Data safety → Delete account URL |
| Terms of use | https://memo-3d4p.onrender.com/terms | **No, after deployment** | — (optional; linked in the app) |
| Data retention | https://memo-3d4p.onrender.com/data-retention | **No, after deployment** | — |
| Community guidelines | https://memo-3d4p.onrender.com/community-guidelines | **No, after deployment** | — |
| WhatsApp consent | https://memo-3d4p.onrender.com/whatsapp-consent | **No, after deployment** | — |
| Support | https://memo-3d4p.onrender.com/support | **No, after deployment** | Store settings → Website (optional) |
| Open-source licenses | https://memo-3d4p.onrender.com/licenses | **No, after deployment** | — |

## After deployment, check

```bash
for p in privacy terms data-retention community-guidelines whatsapp-consent account/delete support licenses; do
  printf '%-22s ' "$p"; curl -s -o /dev/null -w '%{http_code}\n' "https://memo-3d4p.onrender.com/$p"
done
```

Every line must print `200`. Also open `/privacy` on a phone and check that the developer name and support email appear (set `DEVELOPER_NAME` and `SUPPORT_EMAIL` on both Render services).

## Note on the server address

`memo-3d4p.onrender.com` is a hosting sub-domain. It's acceptable to Google, but if the service ever moves, the URL changes and Play Console must be updated. A domain of your own (for example `memo.<yourdomain>`) pointing at Render would make the links permanent. **OPTIONAL.**
