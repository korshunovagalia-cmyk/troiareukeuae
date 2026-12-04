# TROI UAE — WhatsApp shop

Static e-commerce site: browse products, add to bag, and send the order as a pre-filled WhatsApp message.

## Before going live
1. **Set your WhatsApp number** in `js/config.js` → `WHATSAPP_NUMBER` (digits only, with country code, e.g. `971501234567`).
2. TROIPEEL Weapon Kit isn't on the price list, so it shows "Price on request". Add a `price` in `js/products.js` to change that.

## Files
- `index.html` — page layout
- `css/styles.css` — design, shared with the TROI clinic site (Almarai + Noto Serif KR; porcelain / plum / celadon)
- `js/site.js` — header, scroll reveals and hero video motion (same as the clinic site)
- `js/products.js` — catalogue: names, descriptions, sizes, AED prices
- `js/app.js` — filters, product popup, bag, WhatsApp checkout
- `assets/` — TROI logos (from the Brand Toolkit) and the hero image

Product photos are saved in `assets/products/` (one JPEG per product, named by product id, resized to 1000 px).

## Run locally
```bash
python3 -m http.server 5173
```
Then open http://localhost:5173. To host it, upload the folder to any static host (Netlify, Vercel, GitHub Pages, cPanel).
