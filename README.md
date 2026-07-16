# Stop Shop Automotive

Self-service parts quoting system for EBC Brakes products.  
Customers select their vehicle, see live pricing, and submit an order.

**Live site:** [zpatienc.github.io/stop-shop-automotive](https://zpatienc.github.io/stop-shop-automotive) *(coming soon)*

---

## What's in this repo

```
public/
├── index.html   ← Single-page app (vehicle select → parts → order)
├── style.css    ← Mobile-first styles
└── app.js       ← All frontend logic (dropdowns, cart, order submit)
```

Only the frontend lives here. All data and tooling is kept separately.

---

## What lives elsewhere

| File | Location |
|------|----------|
| `prices_lookup.json` | Google Drive → Stop Shop Automotive / Live / |
| `vehicles_lookup.json` | Google Drive → Stop Shop Automotive / Live / |
| `00_INDEX.json` + category JSONs | Google Drive → Stop Shop Automotive / Reference / |
| `RSA DEALER PRICELIST.xlsx` | Google Drive → Stop Shop Automotive / Raw / |
| `ebc_pricelist_converter.py` | Local machine only (`~/Scripts/stop-shop-automotive/`) |

---

## Updating the price list

1. Drop the new `.xlsx` into `~/Scripts/stop-shop-automotive/`
2. Run the converter:
   ```bash
   python3 ~/Scripts/stop-shop-automotive/ebc_pricelist_converter.py "NEW PRICELIST.xlsx"
   ```
3. Upload `prices_lookup.json` to Google Drive → Live (replace existing)
4. Upload category JSONs + `00_INDEX.json` to Google Drive → Reference (replace existing)
5. Clear the Apps Script cache — done

Total time: ~5 minutes.

---

## Tech stack

- **Frontend:** Vanilla HTML/CSS/JS — hosted on GitHub Pages
- **Backend:** Google Apps Script (Web App)
- **Data:** JSON files on Google Drive (private)
- **Orders:** Google Sheets ("Stop Shop Admin")
- **Monthly cost:** R0 – R12
