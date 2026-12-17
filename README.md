# Store inventory frontend

A React single-page inventory dashboard built with Vite. It includes a searchable product list,
sorting, inventory summaries, and per-product edit and delete controls.

## Run locally

```bash
npm install
npm run dev
```

Create a production build with `npm run build`.

## Frontend-only preview

The product list starts empty. Adding products is disabled until a backend is connected. Editing and
deleting update only the current React state, so changes reset when the page is refreshed. No
database, browser storage, API, or backend is used. Connect the controls to your FastAPI endpoints
when you are ready to persist changes. Prices are formatted in INR; update the `currency` formatter
in `src/App.jsx` to use another currency.