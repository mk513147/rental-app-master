# RentBook

A small web app for managing rented rooms, in English and Hindi. A Google Sheet is the
database: the app reads and writes it through an Apps Script web app, and you can still
open the Sheet and work in it like Excel.

- **Rooms**: who lives where, this month's bill, and how much is still to collect.
- **Monthly bills**: enter the meter reading; units, electricity and total are worked out
  (same rule as the Sheet's formulas). Mark rent and electricity Paid / Due / N/A.
- **Move to History**: when tenants leave, their details and every bill move to the
  History tabs, and the room shows as empty, ready for new tenants.
- **Language**: English / हिन्दी, switch in Settings (or on the first screen).
- **Privacy**: a PIN on each device, and every call to the Sheet needs a secret access key.

## Google Sheet layout

| Tab | One row per |
|---|---|
| Rooms | room (electricity rate, rent due day, Occupied / Vacant) |
| Stays | group of tenants currently living in a room |
| Tenants | person in a current stay (phone, Aadhaar, parents…) |
| Bills | month of a current stay (rent, meter reading, Paid / Due) |
| History_Stays / History_Tenants / History_Bills | the same, for people who have left |

In the bill tabs, **Units, Electric charge and Total are formulas** the script writes.
Don't rename or reorder the header row: the script refuses to write if the headers change.

## Google Sheet backend (one-time setup)

1. Open the Sheet → **Extensions → Apps Script**.
2. Replace the editor's code with [`apps-script/Code.gs`](apps-script/Code.gs) and save.
3. In the function list at the top choose **createAccessKey** → **Run** → allow access.
   Open **Execution log** and copy the key it printed. Keep it private.
4. **Deploy → New deployment → Web app**: *Execute as* **Me**, *Who has access* **Anyone** → Deploy.
   Copy the web app URL (ends in `/exec`).
5. Open the app, paste the URL and the access key, choose a PIN.

After changing `Code.gs` later: **Deploy → Manage deployments → Edit → New version** (the URL stays the same).
To change the access key, run `createAccessKey` again and reconnect each device.

"Anyone" only means the URL is reachable; without the access key the script returns nothing.

## Develop

```bash
npm install
npm run dev        # app on http://localhost:8797, fake Sheet API on :8798
npm test
npm run build
```

The dev server runs the real `apps-script/Code.gs` against an in-memory spreadsheet filled
with made-up tenants. To connect, open
`http://localhost:8797/connect#url=http://localhost:8798/exec&key=dev-access-key`.

**Never commit real tenant data** (the Excel export, CSVs): `.xlsx` and `.csv` are git-ignored.

## Deploy (GitHub Pages)

`.github/workflows/deploy.yml` tests, builds and publishes on every push to `master`.
In the repo settings, set **Pages → Source** to **GitHub Actions**. Free Pages needs a public
repo; the code holds no secrets (the URL and key live only on each device).
