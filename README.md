# Store Inventory

A single-page inventory dashboard for managing store products. The React frontend
communicates with a FastAPI backend, which stores product data in PostgreSQL.

## Features

- View products with product ID, name, unit price, quantity, total price, and date added
- Search by product name or product ID
- Sort by date added, total price, quantity, or unit price, in either direction
- Add, edit, and delete products
- View product count, total units, and inventory value
- Persist changes through the FastAPI API and PostgreSQL database

## Technology

- **Frontend:** React 19, Vite 7
- **Backend:** FastAPI, Pydantic, SQLAlchemy, Uvicorn
- **Database:** PostgreSQL via psycopg2

## Project layout

```text
.
├── main.py                         # FastAPI routes and application setup
├── models.py                       # API request and response schemas
├── database.py                     # SQLAlchemy engine and session configuration
├── database_models.py              # PostgreSQL product model
├── migrations/
│   └── 001_add_product_metadata.sql
├── src/
│   ├── api.js                      # Frontend API client
│   ├── App.jsx                     # Inventory interface and interactions
│   ├── main.jsx                    # React entry point
│   └── styles.css                  # Application styles
├── index.html
├── package.json
└── requirements.txt
```

## Requirements

- Node.js and npm
- Python
- PostgreSQL

## Setup

### 1. Configure PostgreSQL

Create a PostgreSQL database and make sure the connection configured in
[`database.py`](./database.py) points to it. The current local configuration
expects a database named `inventory_db`.

The backend calls SQLAlchemy's `create_all()` when it starts. This creates the
`products` table if it does not exist, but it does not add columns to a table
that already exists.

If you have the earlier `products` table without `product_id` and `date_added`,
apply the migration once:

```bash
psql -d inventory_db -f migrations/001_add_product_metadata.sql
```

The migration adds those fields, assigns product IDs to existing rows based on
their database IDs, and leaves historical dates empty when they were never
recorded. Keep the migration for setting up or upgrading another database; it
does not need to be rerun every time the application starts.

> [!IMPORTANT]
> Do not commit database credentials. For a real or shared deployment, use
> environment-based secret configuration and restrict database access. The
> current `database.py` connection is configured in source code.

### 2. Install and start the backend

From the project directory:

```bash
python -m venv .venv
```

Activate the virtual environment, then install the Python dependencies:

```bash
# macOS/Linux
source .venv/bin/activate

# Windows PowerShell
.venv\Scripts\Activate.ps1

pip install -r requirements.txt
uvicorn main:app --reload
```

The API is available at `http://localhost:8000`. FastAPI's interactive API
documentation is available at `http://localhost:8000/docs`.

### 3. Install and start the frontend

In a second terminal:

```bash
npm install
cp .env.example .env
npm run dev
```

Open the local URL printed by Vite, usually `http://localhost:5173`. On Windows,
copy `.env.example` to `.env` using your preferred file manager or shell.

The backend CORS configuration allows the frontend origins
`http://localhost:5173` and `http://127.0.0.1:5173`.

## Configuration

| Variable | Used by | Default | Description |
| --- | --- | --- | --- |
| `VITE_API_BASE_URL` | Frontend | `http://localhost:8000` | Base URL for the FastAPI server |

Set `VITE_API_BASE_URL` in the frontend `.env` file if the backend runs at a
different address. The PostgreSQL connection is currently configured in
`database.py`.

## API

The frontend uses these endpoints. `{id}` is the database's integer product
primary key; `product_id` is the separate, user-visible product code.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/products` | List products, newest date added first |
| `GET` | `/product/{id}` | Fetch one product |
| `POST` | `/product` | Create a product (`201 Created`) |
| `PUT` | `/product/{id}` | Update a product |
| `DELETE` | `/product/{id}` | Delete a product (`204 No Content`) |

Create and update requests use JSON with `product_id`, `name`, `price`,
`quantity`, and `date_added` (`YYYY-MM-DD`). The API calculates `total_price`
from price and quantity. A duplicate product ID returns `409 Conflict`; a
missing database ID returns `404 Not Found`.

## Build the frontend

```bash
npm run build
```

To serve the production build locally:

```bash
npm run preview
```
