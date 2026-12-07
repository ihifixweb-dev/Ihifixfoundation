# Website forms → Google Sheets

Every form on the site (newsletter, contact, partnership enquiry, programme interest, volunteer, donation pledge)
is saved to one Google Sheet, one tab per form, through the Apps Script in `Code.gs`.

## 1. Create the sheet and script

1. Create a Google Sheet (for example "Ihifix website forms") in the account that should own the data.
2. In the sheet: **Extensions → Apps Script**. Delete the sample code and paste all of `Code.gs`. Save.
3. **Project Settings** (gear icon) → **Script properties** → **Add script property**:
   - Property: `SHARED_SECRET`
   - Value: the same value as `GOOGLE_SHEETS_SECRET` in `.env.local`
4. Back in the editor, choose the `setup` function and click **Run**. Approve the permission prompt
   (choose your account → Advanced → Go to project → Allow). The six tabs appear in the sheet.

## 2. Deploy it as a web app

1. **Deploy → New deployment** → type **Web app**.
2. Execute as: **Me**. Who has access: **Anyone**. Click **Deploy**.
3. Copy the **Web app URL** (ends in `/exec`).

"Anyone" only lets the site reach the script; nothing is written without the shared secret.

## 3. Connect the website

- Local: put the URL in `.env.local` as `GOOGLE_SHEETS_WEBHOOK_URL=...` and restart `npm run dev`.
- Vercel: Project → **Settings → Environment Variables** → add `GOOGLE_SHEETS_WEBHOOK_URL` and
  `GOOGLE_SHEETS_SECRET` (same values) for Production and Preview, then redeploy.

## Changing the script later

Edit `Code.gs`, paste it again, then **Deploy → Manage deployments → Edit (pencil) → Version: New version → Deploy**.
This keeps the same URL. A brand-new deployment would give a new URL that must be updated in Vercel.
