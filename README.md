# Wing Meow Nails

React + Vite storefront for the Wing Meow Nails press-on nail shop.

## Run locally

In Windows PowerShell, use the `.cmd` shim so PowerShell does not try to run the blocked `npm.ps1` script. From the workspace root:

```powershell
cd outputs/wing-meow-react
npm.cmd install
npm.cmd run dev
```

If PowerShell is already open in `outputs/wing-meow-react`, start with `npm.cmd install` instead of the `cd` line.

You can also double-click `start-windows.cmd` from this folder.

## Production build

```powershell
npm.cmd run build
npm.cmd run preview
```

## Push to Git

If PowerShell says `git` is not recognized, install Git for Windows from the [official Git download page](https://git-scm.com/download/win). During setup, keep the option **Git from the command line and also from 3rd-party software** selected. Then close and reopen PowerShell. Confirm it is available with:

```powershell
git --version
```

Run the following from this project folder after adding your Git remote:

```bash
git init
git add .
git commit -m "Build Wing Meow Nails React storefront"
git branch -M main
git remote add origin <your-repository-url>
git push -u origin main
```

## Features

- Responsive layouts for mobile, tablet, and desktop screens
-   Scrollable product categories and category filtering
- Search by product name or SKU
- Product detail, image gallery, shape, size, and quantity selection
- Favorites and cart saved in local storage
- Checkout form, shipping calculation, payment selection, and demo discount codes
- LINE LIFF order messages with a LINE Messaging API receipt reply

## LINE setup

The checkout sends an order message through LIFF when opened from the shop's LINE chat. The Vercel function at `/api/line/webhook` verifies incoming LINE webhook signatures and replies with an order receipt summary.

1. Enable Messaging API for the LINE OA and choose the `WING-MEOW NAILS` provider, the same provider used by the LINE Login/LIFF channel.
2. In the LINE Developers Messaging API channel, set the webhook URL to `https://wing-meow-react.vercel.app/api/line/webhook` and enable **Use webhook**. Enable Chat for the OA, and turn off OA Manager auto-replies if they would send duplicate responses.
3. Copy the Messaging API channel's channel access token and channel secret into Vercel Project Settings → Environment Variables as `LINE_CHANNEL_ACCESS_TOKEN` and `LINE_CHANNEL_SECRET`. These are server-only secrets; never add them to a `VITE_` variable or commit them.
4. Publish the LINE Login channel when ready for customers. While its status is Developing, only Admin/Tester LINE accounts can use the LIFF app.
5. Add the LIFF URL `https://liff.line.me/2013155559-IWrXvoJi` to the OA rich menu so customers open the shop from the OA chat. `liff.sendMessages()` sends into the chat where the LIFF app was launched.
6. Deploy the latest code to Vercel and use the Messaging API **Verify** button to confirm the webhook endpoint.

The LINE response is an order summary, not a tax invoice. Orders and slips are stored in the Google Sheet and Drive folder configured below.

## Orders, payment slips, and Google Sheets

The first order flow uses a Google Sheet as the order register. Customers place an order, see the payment QR and total, upload a slip, and can check their order status using their order number and phone. The store checks the slip manually, enters a queue number, and changes the sheet status to `ชำระแล้ว`. An Apps Script edit trigger then sends the paid receipt and queue number to the customer's LINE account when a LINE user ID was saved from LIFF.

### Connect a Google Sheet

1. Create a Google Sheet for orders. Copy its ID from the URL between `/d/` and `/edit`.
2. Open **Extensions → Apps Script** and paste the contents of `google-apps-script/Code.gs`.
3. In Apps Script **Project Settings → Script Properties**, add:
   - `SPREADSHEET_ID`: the ID copied from the Google Sheet.
   - `ORDERS_API_KEY`: a long random secret you create. Use the same value in Vercel as `GOOGLE_SHEETS_API_KEY`.
   - `SLIPS_FOLDER_ID`: optional Google Drive folder ID for uploaded slips. If omitted, slips go into the script owner's Drive root.
   - `LINE_CHANNEL_ACCESS_TOKEN`: the Messaging API channel access token for sending paid receipts. This is a server-side secret; do not put it in the React app or sheet.
4. In Apps Script, choose **Deploy → New deployment → Web app**, set **Execute as: Me**, and allow access to **Anyone**. The script checks the shared secret before it accepts any action. Copy the URL ending in `/exec`.
5. In Vercel → Project → **Settings → Environment Variables**, add `GOOGLE_SHEETS_WEB_APP_URL` (the `/exec` URL) and `GOOGLE_SHEETS_API_KEY` (the same secret). Add `VITE_PROMPTPAY_QR_URL=/assets/promptpay-qr.png` and `PROMPTPAY_QR_PUBLIC_URL=https://wing-meow-react.vercel.app/assets/promptpay-qr.png` after the QR image is placed at `public/assets/promptpay-qr.png`.
6. In Apps Script **Triggers**, add a trigger for `onOrderSheetEdit`, event source **From spreadsheet**, event type **On edit**. Approve the requested Google and LINE permissions.
7. Deploy the latest site and Apps Script version. Apps Script creates an `Orders` sheet with the needed columns on the first order.

After each slip arrives, open its Drive link in the sheet and verify the amount and transfer reference. Enter a queue number, then set `สถานะชำระ` to exactly `ชำระแล้ว`. The customer can refresh the order page to see the updated status, and the LINE receipt is sent automatically if the customer opened the LIFF shop and the saved LINE user can receive messages from the OA. Orders placed outside LINE still save to the sheet, but LINE cannot message those customers unless they link LINE through LIFF and add the OA.

Slip files are limited to 3 MB. The sheet contains customer contact and delivery details, so keep the sheet and Drive folder private and grant access only to store staff. Google Apps Script is the lightweight first version; for high order volume, use a dedicated database and storage service instead.

## Sample discount codes

- `MEOW10`: 10% off the item subtotal
- `NAIL50`: ฿50 off the item subtotal

Update these codes in `src/App.jsx` before publishing a real campaign.
