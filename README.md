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
- Optional LINE OA link and LIFF initialization

## LINE setup

Copy `.env.example` to `.env` and set `VITE_LINE_OA_URL` to the shop's LINE OA add-friend link. Set `VITE_LIFF_ID` after creating a LIFF app and deploying this site to an HTTPS URL. Never put a Messaging API channel secret or access token in this frontend project; those belong on a server.

Orders currently stay in the customer's browser as a front-end demo. To receive real orders, connect the checkout to a backend or a protected server endpoint.

## Sample discount codes

- `MEOW10`: 10% off the item subtotal
- `NAIL50`: ฿50 off the item subtotal

Update these codes in `src/App.jsx` before publishing a real campaign.
