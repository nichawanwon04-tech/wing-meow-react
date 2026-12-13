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

The LINE response is an order receipt/summary, not a tax invoice. The order is also saved in the customer's browser; persistent order management still needs a database/backend.

## Sample discount codes

- `MEOW10`: 10% off the item subtotal
- `NAIL50`: ฿50 off the item subtotal

Update these codes in `src/App.jsx` before publishing a real campaign.
