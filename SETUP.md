# RentBook setup guide

RentBook has **no server**. Each person signs in with their own Google account, and the app
keeps their data in a Google Sheet in **their own Google Drive**. You set things up once (about
20 minutes). After that, anyone you send the link to can use it without any technical steps.

- **Part 1** is for you, once: connect the app to Google and publish it.
- **Part 2** is for you: move your current Sheet over.
- **Part 3** is for your friends: the steps to send them.
- **Part 4** covers developing on your computer, and **Part 5** covers fixing problems.

---

## Part 1 – One-time setup (you)

You need a Google account and this repo on GitHub. Below, replace:

- `YOURNAME` with your GitHub username
- `REPO` with this repository's name (for example `rental-app-master`)

Your app's address will be **`https://YOURNAME.github.io/REPO/`**.

### Step 1. Create a Google Cloud project

1. Open <https://console.cloud.google.com/> and sign in.
2. Click the project picker at the top, then **New project**.
3. For the name, type `RentBook` and click **Create**. Make sure the new project is selected
   at the top.

### Step 2. Turn on three Google APIs

1. Go to **APIs & Services → Library**.
2. Search for each of these, open it and click **Enable**:
   - **Google Sheets API**
   - **Google Drive API**
   - **Google Picker API**

### Step 3. Set up the sign-in screen (OAuth consent screen)

1. Go to **APIs & Services → OAuth consent screen**. In newer consoles this is under
   **Google Auth Platform**. Click **Get started**.
2. Fill in the **App information**:
   - App name: `RentBook`
   - User support email: your email
3. For **Audience**, choose **External**.
4. Enter your email as the contact email, accept the policy, then click **Create**.
5. Open **Branding** and fill in:
   - App home page: `https://YOURNAME.github.io/REPO/`
   - App privacy policy link: `https://YOURNAME.github.io/REPO/privacy.html`. This page is
     already included in the app.
   - Authorized domains: `YOURNAME.github.io`
6. Open **Data access → Add or remove scopes**. In the panel that opens, type `drive.file`
   in the **Filter** box at the top of the table, tick `.../auth/drive.file` ("See, edit,
   create and delete only the specific Google Drive files you use with this app"), then click
   **Update** and **Save**.
   > This is the only permission RentBook asks for. It **cannot** see the rest of anyone's
   > Drive: only the Sheet it made or the Sheet they picked.

   **Not in the list?** Try these, in order:
   - The list only shows APIs that are turned on **in this project**. Check that the project
     picker at the top still says `RentBook`, and that **Google Drive API** shows as enabled
     (Step 2). Then close the panel and open it again.
   - Scroll to the bottom of the panel to **Manually add scopes**, paste
     `https://www.googleapis.com/auth/drive.file`, click **Add to table**, then **Update** and
     **Save**.
   - If neither works, skip this step for now. While the app is in Testing, sign-in works
     without it, because the app asks for the permission itself when someone signs in. You
     only need the scope listed here when you publish the app.
7. Open **Audience → Test users → Add users**. Add your own Gmail and the Gmail addresses of
   the friends who will test it first.

> **Testing vs. published.** While the app is in **Testing**, only the test users you list
> (up to 100) can sign in, and they will see a "Google hasn't verified this app" screen. They
> tap **Continue** to get past it. When you're ready for everyone, go to **Audience →
> Publish app**. RentBook only uses `drive.file`, which Google counts as a non-sensitive
> permission, so it does not need Google's full security review. Google may still ask you to
> verify the app's name and logo (brand verification) before showing them on the sign-in
> screen.

### Step 4. Create the sign-in key (OAuth client ID)

1. Go to **APIs & Services → Credentials** (or **Google Auth Platform → Clients**).
2. Click **Create credentials → OAuth client ID**.
3. For the application type, choose **Web application**. For the name, type `RentBook web`.
4. Under **Authorized JavaScript origins**, add both of these:
   - `https://YOURNAME.github.io`
   - `http://localhost:8797`
5. Under **Authorized redirect URIs**, add both of these. **Keep the slash at the end.**
   - `https://YOURNAME.github.io/REPO/`
   - `http://localhost:8797/`
6. Click **Create** and copy the **Client ID**. It ends in `.apps.googleusercontent.com`.

### Step 5. Create the file-picker key (API key)

This key is used to open a shared Sheet (family sharing, and moving a Sheet from the old version).

1. In **APIs & Services → Credentials**, click **Create credentials → API key**, then copy the
   key.
2. Click **Edit API key** to restrict it:
   - Under **Application restrictions**, choose **Websites** and add
     `https://YOURNAME.github.io/*` and `http://localhost:8797/*`.
   - Under **API restrictions**, choose **Restrict key** and tick only **Google Picker API**.
     This list only shows APIs that are turned on in this project. If Google Picker API
     isn't there, enable it in Step 2 (check that the project picker at the top says
     `RentBook`), then reload this page.
3. Click **Save**.

### Step 6. Copy your project number

Open the Cloud console **Dashboard** (or **IAM & Admin → Settings**) and copy the
**Project number**. It's all digits, for example `123456789012`.

### Step 7. Give the three values to GitHub

1. On GitHub, open your repo and go to **Settings → Secrets and variables → Actions**, then the
   **Variables** tab.
2. Click **New repository variable** three times to add:

   | Name | Value |
   |---|---|
   | `GOOGLE_CLIENT_ID` | the Client ID from Step 4 |
   | `GOOGLE_API_KEY` | the API key from Step 5 |
   | `GOOGLE_APP_ID` | the project number from Step 6 |

   These are not secret passwords. Google only accepts them from your app's address, which is
   why they are *variables*, not *secrets*.
3. Go to **Settings → Pages**. Under **Source**, choose **GitHub Actions**.
4. Push to `main`, or open **Actions → Deploy to GitHub Pages → Run workflow**. Wait about 2
   minutes for it to go green.

### Step 8. Check that it works

Open `https://YOURNAME.github.io/REPO/`, tap **Sign in with Google**, then **Start a new
RentBook**. A Sheet called "RentBook – Your Name" appears in your Google Drive. You're done.

---

## Part 2 – Move your current Sheet (you)

Your existing Google Sheet keeps working as it is. Nothing needs to be copied.

1. Open the app and sign in with **the Google account that owns your current Sheet**.
2. Copy your Sheet's id: the long part of its address between `/d/` and `/edit`. Then open
   `https://<your app address>/open#s=<the id>`, tap **Open the RentBook shared with me** and
   pick it. The app adds the new columns it needs (guardian details, a Settings tab) on the
   right. Your rows are not touched. From then on it is this account's RentBook: each Google
   account has one, and every device opens it by itself.
3. Go to **Settings → Your details** and add your house name, your WhatsApp number and your
   UPI ID. They appear on bills and on the tenant form.
4. Family members: go to **Settings → People → Share with someone**, enter their Gmail and
   choose **Can edit** or **Can only view**. Then send them the app link it gives you. They now
   sign in with Google; the old usernames and passwords are no longer used.
5. Optional clean-up:
   - Delete the old **Users** tab in the Sheet. It holds the old password hashes and is no
     longer needed.
   - In the Sheet, open **Extensions → Apps Script → Deploy → Manage deployments** and
     **Archive** the old web app. The old script is no longer used.

---

## Part 3 – For your friends (send them this)

> **RentBook: rent, electricity and tenants, kept in your own Google Drive.**
>
> 1. Open **https://YOURNAME.github.io/REPO/** on your phone.
> 2. Tap **Sign in with Google** and allow it. (If Google says it "hasn't verified this app",
>    tap **Continue**. You are on my list of testers.)
> 3. Tap **Start a new RentBook**. This makes a Google Sheet in *your* Drive. Nobody else can
>    see it, not even me.
> 4. Go to **Settings → Your details** and add your name, WhatsApp number and UPI ID.
> 5. Go to **Rooms → Add room** for each room. Then open a room and either tap **Add tenants**
>    or **Tenant form** to send the tenant a link so they fill in their own details.
> 6. Each month, type the meter reading and tap **Make bill**, then **Send bill** to WhatsApp
>    the tenant a bill picture with a UPI QR code.
> 7. Optional: use **Install** (Android) or **Share → Add to Home Screen** (iPhone) to get an
>    app icon.

While the app is in **Testing** (Step 3), add each friend's Gmail under **Audience → Test
users** before they try. Once you publish the app, anyone can sign in.

---

## Part 4 – Develop on your computer

```bash
npm install
npm run dev        # http://localhost:8797
npm test
```

- **Without Google keys**, the dev app offers **Try with sample data**: made-up rooms and
  tenants kept in your browser, run through the same rules as a real Sheet.
- **With Google keys**, create a file called `.env.local` in the project folder. Git ignores
  it.

  ```bash
  VITE_GOOGLE_CLIENT_ID=1234-abc.apps.googleusercontent.com
  VITE_GOOGLE_API_KEY=AIza...
  VITE_GOOGLE_APP_ID=123456789012
  ```

  Then restart `npm run dev`. `http://localhost:8797` must be in the client's origins and
  redirect URIs (Step 4).

---

## Part 5 – If something goes wrong

| What you see | What to do |
|---|---|
| `Error 400: redirect_uri_mismatch` | The redirect URI in Step 4 must be exactly `https://YOURNAME.github.io/REPO/`, including the slash at the end. Changes can take a few minutes to apply. |
| "Access blocked: RentBook has not completed the Google verification process" | That person isn't a test user. Add them in **Audience → Test users**, or publish the app. |
| "RentBook needs the Google Drive permission…" | On Google's screen they unticked the Drive box. Sign in again and leave it ticked. |
| **Open the RentBook shared with me** shows a blank or error box | Check that the Picker API is enabled (Step 2), the API key allows your site (Step 5), and the `GOOGLE_API_KEY` and `GOOGLE_APP_ID` variables are set (Step 7). Then redeploy. |
| "The Google Sheets or Drive API isn't turned on" | Enable the APIs in Step 2 for **the same project** as the client ID. |
| "Column names in the Sheet were changed" | Someone renamed a header in the Sheet. Put the original name back. New columns are fine on the far right. |
| "Google sign-in isn't set up for this copy" | The three GitHub variables are missing, or the site was built before you added them. Run the deploy workflow again. |
| The app asks you to **Continue with Google** now and then | This is normal. Google sign-ins last an hour. The app renews them by itself when it opens, and asks only if the hour runs out while it's open. |

**Limits.** The Google Sheets API is free. One Google Cloud project can make about 300 Sheet
requests a minute, which is plenty for friends and family.
