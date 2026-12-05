# RentBook

A small web app for managing rented rooms, in English and Hindi. A Google Sheet is the
database: the app reads and writes it through an Apps Script web app, and you can still
open the Sheet and work in it like Excel.

- **Rooms**: who lives where, this month's bill, and how much is still to collect.
- **Monthly bills**: enter the meter reading; units, electricity and total are worked out
  (same rule as the Sheet's formulas). Mark rent and electricity Paid / Due / N/A.
- **Move to History**: when tenants leave, their details and every bill move to the
  History tabs, and the room shows as empty, ready for new tenants.
- **Income**: collected rent and electricity per month and per room, for Jan–Dec or the
  Apr–Mar financial year (tenants who left included).
- **People and logins**: everyone logs in with their own username and password. Roles:
  **Owner** (everything, manages people), **Editor** (bills, tenants, rooms), **Viewer** (reads
  only). Each row records who changed it last ("Updated by", "Updated at").
- **Receipts and deposits**: send a payment receipt on WhatsApp; keep each stay's security
  deposit and whether it was returned.
- **Look**: light, dark or automatic theme, five accent colours, English / हिन्दी.
- **Privacy**: passwords are stored only as salted hashes, an optional PIN on each device,
  and the Sheet answers nothing without a login or the owner's access key.

## Google Sheet layout

| Tab | One row per |
|---|---|
| Rooms | room (electricity rate, rent due day, Occupied / Vacant) |
| Stays | group of tenants currently living in a room |
| Tenants | person in a current stay (phone, Aadhaar, parents…) |
| Bills | month of a current stay (rent, meter reading, Paid / Due) |
| History_Stays / History_Tenants / History_Bills | the same, for people who have left |
| Users | person who can log in (username, role, Active, password hash — never the password) |

In the bill tabs, **Units, Electric charge and Total are formulas** the script writes.
Don't rename or reorder the header row: the script refuses to write if the headers change.
New columns from a newer script version are added to the right automatically.
To lock someone out at once, set their **Active** cell in the Users tab to `No`.

## Google Sheet backend (one-time setup)

1. Open the Sheet → **Extensions → Apps Script**.
2. Replace the editor's code with [`apps-script/Code.gs`](apps-script/Code.gs) and save.
3. In the function list at the top choose **createAccessKey** → **Run** → allow access.
   Open **Execution log** and copy the key it printed. Keep it private.
4. **Deploy → New deployment → Web app**: *Execute as* **Me**, *Who has access* **Anyone** → Deploy.
   Copy the web app URL (ends in `/exec`).
5. Open the app, tap **Owner? Use the access key**, and paste the key.
6. **Settings → People → Add person**: add yourself as **Owner** with a password, then log out
   and log in with it (so your changes show your name). Add family members the same way and
   use **Share login link** to send them the link with their username; tell them the
   password yourself.
7. Optional, recommended: choose **setUpWeeklyBackup** → **Run** in the Apps Script editor.
   It copies the spreadsheet every Sunday into the Drive folder "RentBook backups" (newest 8 kept).

After changing `Code.gs` later: **Deploy → Manage deployments → Edit → New version** (the URL stays the same).
If Google asks for new permissions, run `setUpWeeklyBackup` once from the editor and allow them.
Don't run `createAccessKey` again unless you want a new master key (it replaces the old one).

"Anyone" only means the URL is reachable; without a login or the access key the script returns nothing.
Five wrong passwords lock that username for 15 minutes. Changing a password, switching a
person off, or "Log out their devices" ends their sessions on every device.

## Develop

```bash
npm install
npm run dev        # app on http://localhost:8797, fake Sheet API on :8798
npm test
npm run build
```

The dev server runs the real `apps-script/Code.gs` against an in-memory spreadsheet filled
with made-up tenants. To log in, open `http://localhost:8797/connect#url=http://localhost:8798/exec`
and use `owner` / `owner123` (or `editor` / `editor123`, `viewer` / `viewer123`), or the
access key `dev-access-key`.

**Never commit real tenant data** (the Excel export, CSVs): `.xlsx` and `.csv` are git-ignored.

## Deploy (GitHub Pages)

`.github/workflows/deploy.yml` tests, builds and publishes on every push to `main`.
In the repo settings, set **Pages → Source** to **GitHub Actions**. Free Pages needs a public
repo; the code holds no secrets (the URL and key live only on each device).

### Shipping an update

Add an entry at the top of [`src/app/releases.ts`](src/app/releases.ts): a higher version,
today's date, and a few short lines for the people using the app (Hindi optional). Push to
`main`. Apps that are open notice the new build when they're opened or come back to the
screen (and every 15 minutes), and show **New version ready** with those lines and an
**Update now** button. It waits until no form is open and no save is still running. A phone
that loads the new version fresh shows **What's new** once instead. Settings shows the
version and a **What's new** link, and keeps an update that was put off with **Later**.

A push without a new entry is still offered as an update, as "Small fixes and improvements".
