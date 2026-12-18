# Store inventory frontend

A React single-page inventory dashboard built with Vite and FastAPI. It includes a searchable
product list, sorting, inventory summaries, and per-product create, edit, and delete controls.

## Run locally

```bash
npm install
npm run dev
```

Create a production build with `npm run build`.

## Run the application

1. Apply `migrations/001_add_product_metadata.sql` to the PostgreSQL database once. The existing
   `products` table has an integer `id` and product details, but no `product_id` or `date_added`
   columns. The migration adds those fields, assigns existing rows IDs such as `PRD-000001` using
   their existing integer IDs, and leaves historical dates empty because they were not recorded.
2. Start the FastAPI server from the project directory:

   ```bash
   .venv/bin/uvicorn main:app --reload
   ```

3. In another terminal, start Vite:

   ```bash
   npm run dev
   ```

The frontend calls `http://localhost:8000` by default. Override this with
`VITE_API_BASE_URL` in a local `.env` file when needed. CORS must allow the frontend's origin.
Product create, update, and delete requests are sent to FastAPI and persisted in PostgreSQL.
Prices are formatted in INR; update the `currency` formatter in `src/App.jsx` to use another currency.