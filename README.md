# RentBook

A small web app for managing rented rooms, in English and Hindi. Each person signs in with
Google, and their data lives in a Google Sheet in **their own Google Drive**. The app has no
server and no database of its own, and you can still open the Sheet and work in it like Excel.

**Setting it up for yourself and your friends: see [SETUP.md](SETUP.md)** (step by step,
about 20 minutes, once).

- **Rooms**: who lives where, this month's bill, and how much is still to collect.
- **Monthly bills**: enter the meter reading; units, electricity and total are worked out
  (the Sheet holds the same formulas). Mark rent and electricity Paid / Due / N/A.
- **Record payment**: type what the tenant actually paid. A part payment is kept on the bill
  ("Part paid") and the rest stays due; money clears the oldest dues first, so late or
  lump-sum payments land in the right months. The date it came in is saved ("Paid on").
- **Send bill**: a bill picture with earlier dues, the due date and a UPI QR code, shared
  straight to the tenant's WhatsApp (or sent as text).
- **Tenant form**: send a link or QR code to the tenants of a room. They fill in their own
  details, Aadhaar and guardian on their phone, and the form is encrypted on their phone so
  only the owner's app can open it. It reaches you over WhatsApp; no server ever sees it.
- **Tenants**: phone, Aadhaar, address, guardian (name, relation, phone, address), parents,
  and whether the tenant filled the form themselves.
- **Move to History**: when tenants leave, their details and every bill move to the
  History tabs, and the room shows as empty, ready for new tenants.
- **Income**: collected rent and electricity per month and per room, for Jan–Dec or the
  Apr–Mar financial year (tenants who left included).
- **People**: share the Sheet with family through Google (**Can edit** / **Can only view**)
  from Settings → People. Each row records who changed it last ("Updated by", "Updated at").
- **Your details**: house name, owner name, WhatsApp number, UPI ID and address, used on
  bills, reminders and the tenant form.
- **Receipts, deposits, backups**: each stay's security deposit and whether it was returned;
  a backup copy of the Sheet in one tap; Google Sheets' own version history.
- **Look**: light, dark or automatic theme, six accent colours, English / हिन्दी, and an
  optional PIN on each device.

## Google Sheet layout

| Tab | One row per |
|---|---|
| Rooms | room (electricity rate, rent due day, Occupied / Vacant) |
| Stays | group of tenants currently living in a room |
| Tenants | person in a current stay (phone, Aadhaar, guardian, parents…) |
| Bills | month of a current stay (rent, meter reading, Paid / Due) |
| History_Stays / History_Tenants / History_Bills | the same, for people who have left |
| Settings | your details, and the key that opens tenant forms |

In the bill tabs, **Units, Electric charge and Total are formulas** the app writes.
Don't rename or reorder the header row: the app refuses to write if the headers change.
When a newer version adds columns, it puts them on the right automatically.

The app asks Google only for `drive.file`: it can open the Sheets it created or the ones you
picked, and nothing else in your Drive. See [public/privacy.html](public/privacy.html).

## Develop

```bash
npm install
npm run dev        # http://localhost:8797
npm test
npm run build
```

Without Google keys, the dev server offers **Try with sample data**: made-up rooms and
tenants in an in-memory Sheet kept in your browser's storage, run through the same engine
the real app uses (`src/api/engine.ts`). To use real Google sign-in locally, put the
`VITE_GOOGLE_*` values in `.env.local` (see [SETUP.md](SETUP.md), Part 4).

**Never commit real tenant data** (the Excel export, CSVs): `.xlsx` and `.csv` are git-ignored.

## Deploy (GitHub Pages)

`.github/workflows/deploy.yml` tests, builds and publishes on every push to `main`. It reads
the repository variables `GOOGLE_CLIENT_ID`, `GOOGLE_API_KEY` and `GOOGLE_APP_ID`
([SETUP.md](SETUP.md), Step 7). In the repo settings, set **Pages → Source** to
**GitHub Actions**. Free Pages needs a public repo; the code holds no secrets.

### Shipping an update

Add an entry at the top of [`src/app/releases.ts`](src/app/releases.ts): a higher version,
today's date, and a few short lines for the people using the app (Hindi optional). Push to
`main`. Apps that are open notice the new build when they're opened or come back to the
screen (and every 15 minutes), and show **New version ready** with those lines and an
**Update now** button. It waits until no form is open and no save is still running. A phone
that loads the new version fresh shows **What's new** once instead. Settings shows the
version and a **What's new** link, and keeps an update that was put off with **Later**.

A push without a new entry is still offered as an update, as "Small fixes and improvements".
