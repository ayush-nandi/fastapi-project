import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { productsApi } from "./api.js";

const today = () => {
  const date = new Date();
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return localDate.toISOString().slice(0, 10);
};

const currency = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
});

const formatCurrency = (value) => currency.format(value);

const formatDate = (value) => value
  ? new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${value}T00:00:00Z`))
  : "Not recorded";

function decodeProduct(product) {
  if (
    !product ||
    !Number.isInteger(Number(product.id)) ||
    typeof product.product_id !== "string" ||
    typeof product.name !== "string" ||
    !Number.isFinite(Number(product.price)) ||
    !Number.isFinite(Number(product.quantity))
  ) {
    throw new Error("The API returned a product with missing or invalid fields.");
  }

  return {
    id: Number(product.id),
    productId: product.product_id,
    name: product.name,
    price: Number(product.price),
    quantity: Number(product.quantity),
    dateAdded: product.date_added || null,
  };
}

const emptyProductForm = () => ({
  productId: "",
  name: "",
  price: "",
  quantity: "",
  dateAdded: today(),
});

function Icon({ name, size = 20, className = "" }) {
  const paths = {
    box: <><path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z" /><path d="m4.5 7.7 7.5 4.2 7.5-4.2M12 12v9" /></>,
    grid: <><rect x="3.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="3.5" y="13.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="13.5" width="7" height="7" rx="1.5" /></>,
    search: <><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 4 4" /></>,
    plus: <><path d="M12 5v14M5 12h14" /></>,
    arrow: <><path d="M5 12h14M13 6l6 6-6 6" /></>,
    close: <><path d="m6 6 12 12M18 6 6 18" /></>,
    chevron: <path d="m7 10 5 5 5-5" />,
    bag: <><path d="M5 8h14l1 12H4L5 8Z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /></>,
    layers: <><path d="m12 3 9 5-9 5-9-5 9-5Z" /><path d="m3 12 9 5 9-5M3 16l9 5 9-5" /></>,
    coins: <><circle cx="8" cy="8" r="5" /><path d="M13 5.5a5 5 0 1 1-4.5 7M8 6v4l2.5 1.5M14 14h6M17 11v6" /></>,
    calendar: <><rect x="3.5" y="5" width="17" height="15" rx="2" /><path d="M7.5 3.5v3M16.5 3.5v3M3.5 9h17" /></>,
    sort: <><path d="M8 5v14M4.5 8.5 8 5l3.5 3.5M16 19V5m-3.5 3.5L16 5l3.5 3.5" /></>,
    sparkle: <><path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z" /><path d="m19 15 .8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15Z" /></>,
    edit: <><path d="m14 5 5 5M4 20l4.3-.9L19 8.4 15.6 5 4.9 15.7 4 20Z" /></>,
    trash: <><path d="M4 7h16M10 11v6M14 11v6M5.5 7l.8 13h11.4l.8-13M9 7V4h6v3" /></>,
  };

  return (
    <svg
      aria-hidden="true"
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths[name]}
    </svg>
  );
}

function MetricCard({ icon, label, value, detail, tone }) {
  return (
    <article className="metric-card">
      <div className={`metric-icon metric-icon--${tone}`}>
        <Icon name={icon} size={19} />
      </div>
      <div className="metric-copy">
        <p className="metric-label">{label}</p>
        <p className="metric-value">{value}</p>
        <p className="metric-detail">{detail}</p>
      </div>
    </article>
  );
}

function ProductDialog({ open, product, onClose, onSave, products }) {
  const dialogRef = useRef(null);
  const [form, setForm] = useState(emptyProductForm);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const closeDialog = () => {
    setForm(emptyProductForm());
    setError("");
    onClose();
  };

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      setForm(product
        ? {
            productId: product.productId,
            name: product.name,
            price: String(product.price),
            quantity: String(product.quantity),
            dateAdded: product.dateAdded,
          }
        : emptyProductForm());
      setError("");
      dialog.showModal();
    }
    if (!open && dialog.open) dialog.close();
  }, [open, product]);

  const updateField = (event) => {
    setError("");
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  };

  const submitProduct = async (event) => {
    event.preventDefault();
    const productId = form.productId.trim();
    if (products.some((item) => (
      item.id !== product?.id &&
      item.productId.toLowerCase() === productId.toLowerCase()
    ))) {
      setError("Another product already uses that product ID.");
      return;
    }

    setSaving(true);
    setError("");
    try {
      await onSave(product?.id ?? null, {
        productId,
        name: form.name.trim(),
        price: Number(form.price),
        quantity: Number(form.quantity),
        dateAdded: form.dateAdded,
      });
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <dialog
      className="product-dialog"
      ref={dialogRef}
      aria-labelledby="dialog-title"
      onClose={closeDialog}
      onClick={(event) => {
        if (event.target === dialogRef.current) closeDialog();
      }}
    >
      <div className="dialog-heading">
        <div>
          <p className="eyebrow">Product details</p>
          <h2 id="dialog-title">{product ? "Edit product" : "Add a product"}</h2>
        </div>
        <button className="icon-button dialog-close" type="button" onClick={closeDialog} aria-label="Close dialog">
          <Icon name="close" size={19} />
        </button>
      </div>

      <form className="product-form" onSubmit={submitProduct}>
        <div className="form-grid">
          <label className="field">
            <span>Product ID</span>
            <input
              autoFocus
              autoComplete="off"
              name="productId"
              value={form.productId}
              onChange={updateField}
              placeholder="For example, PRD-1049"
              required
              maxLength={40}
            />
          </label>
          <label className="field">
            <span>Product name</span>
            <input
              name="name"
              value={form.name}
              onChange={updateField}
              placeholder="Enter a product name"
              required
              maxLength={80}
            />
          </label>
          <label className="field">
            <span>Price per unit</span>
            <div className="input-with-prefix">
              <span aria-hidden="true">₹</span>
              <input
                name="price"
                type="number"
                inputMode="decimal"
                min="0.01"
                step="0.01"
                value={form.price}
                onChange={updateField}
                placeholder="0.00"
                required
              />
            </div>
          </label>
          <label className="field">
            <span>Quantity</span>
            <input
              name="quantity"
              type="number"
              inputMode="numeric"
              min="1"
              step="1"
              value={form.quantity}
              onChange={updateField}
              placeholder="Enter units"
              required
            />
          </label>
          <label className="field field--full">
            <span>Date added</span>
            <input name="dateAdded" type="date" value={form.dateAdded} onChange={updateField} required />
          </label>
        </div>

        <div className="total-preview">
          <span>Total price</span>
          <strong>
            {formatCurrency((Number(form.price) || 0) * (Number(form.quantity) || 0))}
          </strong>
        </div>
        {error && <p className="form-error" role="alert">{error}</p>}

        <div className="dialog-actions">
          <button className="button button--quiet" type="button" onClick={closeDialog}>Cancel</button>
          <button className="button button--primary" type="submit">
            {saving ? "Saving…" : product ? "Save changes" : "Add product"}
          </button>
        </div>
      </form>
    </dialog>
  );
}

function DeleteProductDialog({ product, onClose, onConfirm }) {
  const dialogRef = useRef(null);
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (product && !dialog.open) {
      setError("");
      dialog.showModal();
    }
    if (!product && dialog.open) dialog.close();
  }, [product]);

  const confirmDelete = async () => {
    setDeleting(true);
    setError("");
    try {
      await onConfirm();
    } catch (deleteError) {
      setError(deleteError.message);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <dialog
      className="confirm-dialog"
      ref={dialogRef}
      aria-labelledby="delete-title"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === dialogRef.current) onClose();
      }}
    >
      {product && (
        <>
          <div className="confirm-icon"><Icon name="trash" size={20} /></div>
          <h2 id="delete-title">Delete this product?</h2>
          <p>
            <strong>{product.name}</strong> will be permanently removed from your inventory.
          </p>
          {error && <p className="form-error" role="alert">{error}</p>}
          <div className="dialog-actions">
            <button className="button button--quiet" type="button" onClick={onClose}>Cancel</button>
            <button className="button button--danger" type="button" onClick={confirmDelete} disabled={deleting}>
              {deleting ? "Deleting…" : "Delete product"}
            </button>
          </div>
        </>
      )}
    </dialog>
  );
}

export default function App() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("dateAdded");
  const [sortDirection, setSortDirection] = useState("desc");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [productToDelete, setProductToDelete] = useState(null);
  const [notice, setNotice] = useState("");

  const loadProducts = useCallback(async (signal) => {
    setLoading(true);
    setLoadError("");
    try {
      const response = await productsApi.list(signal);
      if (!Array.isArray(response)) {
        throw new Error("The API response for products must be a list.");
      }
      setProducts(response.map(decodeProduct));
    } catch (error) {
      if (error.name !== "AbortError") setLoadError(error.message);
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void loadProducts(controller.signal);
    return () => controller.abort();
  }, [loadProducts]);

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase();
    return products
      .filter((product) => (
        !query ||
        product.name.toLowerCase().includes(query) ||
        product.productId.toLowerCase().includes(query)
      ))
      .sort((a, b) => {
        const left = sortBy === "totalPrice" ? a.price * a.quantity : a[sortBy];
        const right = sortBy === "totalPrice" ? b.price * b.quantity : b[sortBy];
        if (sortBy === "dateAdded" && !left && right) return 1;
        if (sortBy === "dateAdded" && left && !right) return -1;
        const comparison = typeof left === "number" ? left - right : String(left).localeCompare(String(right));
        return sortDirection === "asc" ? comparison : -comparison;
      });
  }, [products, search, sortBy, sortDirection]);

  const totalUnits = products.reduce((sum, product) => sum + product.quantity, 0);
  const stockValue = products.reduce((sum, product) => sum + product.price * product.quantity, 0);

  const closeProductDialog = () => {
    setDialogOpen(false);
    setEditingProduct(null);
  };

  const saveProduct = async (originalId, updatedProduct) => {
    const response = originalId === null
      ? await productsApi.create(updatedProduct)
      : await productsApi.update(originalId, updatedProduct);
    const savedProduct = decodeProduct(response);
    setProducts((current) => originalId === null
      ? [savedProduct, ...current]
      : current.map((product) => product.id === originalId ? savedProduct : product));
    setSearch("");
    closeProductDialog();
    setNotice(originalId === null
      ? `${savedProduct.name} added to your inventory.`
      : `${savedProduct.name} updated.`);
    window.setTimeout(() => setNotice(""), 3200);
  };

  const deleteProduct = async () => {
    if (!productToDelete) return;
    await productsApi.remove(productToDelete.id);
    setProducts((current) => current.filter((product) => product.id !== productToDelete.id));
    setNotice(`${productToDelete.name} deleted.`);
    setProductToDelete(null);
    window.setTimeout(() => setNotice(""), 3200);
  };

  const directionLabels = sortBy === "dateAdded"
    ? { desc: "Newest first", asc: "Oldest first" }
    : { desc: "High to low", asc: "Low to high" };

  return (
    <div className="app-shell" id="top">
      <aside className="sidebar" aria-label="Main navigation">
        <a className="brand" href="#top" aria-label="Inventory home">
          <span className="brand-mark"><Icon name="layers" size={20} /></span>
          <span>Inventory</span>
        </a>

        <div className="sidebar-group">
          <p className="sidebar-label">Workspace</p>
          <a className="side-link side-link--active" href="#products" aria-current="page">
            <Icon name="grid" size={18} />
            <span>Products</span>
            <span className="side-count">{products.length}</span>
          </a>
        </div>

        <div className="sidebar-note">
          <span className="status-dot" />
          <div>
            <strong>{loadError ? "Backend unavailable" : loading ? "Loading products" : "API connected"}</strong>
            <p>{loadError ? "Check the connection and try again." : "Products come from your database."}</p>
          </div>
        </div>
      </aside>

      <main className="main-content" id="products">
        <header className="topbar">
          <div className="breadcrumb">
            <span>Workspace</span>
            <Icon name="chevron" size={15} className="breadcrumb-chevron" />
            <strong>Products</strong>
          </div>
          <div className="topbar-right">
            <span className="date-stamp"><Icon name="calendar" size={16} /> {formatDate(today())}</span>
            <span className="avatar" aria-label="Store account">S</span>
          </div>
        </header>

        <div className="page-wrap">
          <section className="page-heading" aria-labelledby="page-title">
            <div>
              <p className="eyebrow">Your store</p>
              <h1 id="page-title">Product inventory</h1>
              <p className="page-subtitle">A clear view of the products, prices, and quantities in your store.</p>
              <p className="backend-note" id="backend-note" role={loadError ? "alert" : undefined}>
                {loadError || "Products and changes are saved through the FastAPI backend."}
              </p>
            </div>
            <button
              className="button button--primary add-button"
              type="button"
              disabled={loading || Boolean(loadError)}
              onClick={() => {
                setEditingProduct(null);
                setDialogOpen(true);
              }}
              aria-describedby="backend-note"
            >
              <Icon name="plus" size={18} />
              Add product
            </button>
          </section>

          <section className="metrics" aria-label="Inventory summary">
            <MetricCard
              icon="box"
              label="Products"
              value={products.length}
              detail="Items in your catalog"
              tone="green"
            />
            <MetricCard
              icon="bag"
              label="Units in stock"
              value={totalUnits.toLocaleString("en-IN")}
              detail="Across all products"
              tone="sand"
            />
            <MetricCard
              icon="coins"
              label="Inventory value"
              value={formatCurrency(stockValue)}
              detail="Price per unit × quantity"
              tone="blue"
            />
          </section>

          <section className="inventory-panel" aria-labelledby="products-heading">
            <div className="panel-heading">
              <div>
                <h2 id="products-heading">All products</h2>
                <p>Search your catalog or change the list order.</p>
              </div>
              <span className="result-count">{filteredProducts.length} of {products.length} products</span>
            </div>

            <div className="toolbar">
              <div className="search-field">
                <Icon name="search" size={18} />
                <label className="visually-hidden" htmlFor="product-search">
                  Search by product name or ID
                </label>
                <input
                  id="product-search"
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search by name or product ID"
                />
                {search && (
                  <button className="clear-search" type="button" onClick={() => setSearch("")} aria-label="Clear search">
                    <Icon name="close" size={16} />
                  </button>
                )}
              </div>

              <div className="sort-controls">
                <span className="sort-label"><Icon name="sort" size={16} /> Sort by</span>
                <label className="select-wrap">
                  <span className="visually-hidden">Sort products by</span>
                  <select value={sortBy} onChange={(event) => setSortBy(event.target.value)}>
                    <option value="dateAdded">Date added</option>
                    <option value="totalPrice">Total price</option>
                    <option value="quantity">Quantity</option>
                    <option value="price">Price per unit</option>
                  </select>
                  <Icon name="chevron" size={15} />
                </label>
                <label className="select-wrap direction-select">
                  <span className="visually-hidden">Sort order</span>
                  <select value={sortDirection} onChange={(event) => setSortDirection(event.target.value)}>
                    <option value="desc">{directionLabels.desc}</option>
                    <option value="asc">{directionLabels.asc}</option>
                  </select>
                  <Icon name="chevron" size={15} />
                </label>
              </div>
            </div>

            <div className="table-scroll" role="region" aria-label="Product inventory list" tabIndex="0">
              {loadError && (
                <div className="load-error">
                  <p>Products could not be loaded from the backend.</p>
                  <button className="button button--quiet" type="button" onClick={() => void loadProducts()}>
                    Try again
                  </button>
                </div>
              )}
              <table className="product-table">
                <thead>
                  <tr>
                    <th scope="col">Product ID</th>
                    <th scope="col">Product name</th>
                    <th scope="col" className="number-cell">Price per unit</th>
                    <th scope="col" className="number-cell">Quantity</th>
                    <th scope="col" className="number-cell">Total price</th>
                    <th scope="col">Date added</th>
                    <th scope="col" className="actions-heading">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredProducts.map((product) => (
                    <tr key={product.id}>
                      <td><span className="product-id">{product.productId}</span></td>
                      <th scope="row" className="product-name">{product.name}</th>
                      <td className="number-cell">{formatCurrency(product.price)}</td>
                      <td className="number-cell"><span className="quantity-value">{product.quantity}</span></td>
                      <td className="number-cell total-cell">{formatCurrency(product.price * product.quantity)}</td>
                      <td>
                        {product.dateAdded
                          ? <time dateTime={product.dateAdded}>{formatDate(product.dateAdded)}</time>
                          : <span className="unrecorded-date">{formatDate(product.dateAdded)}</span>}
                      </td>
                      <td className="actions-cell">
                        <div className="row-actions">
                          <button
                            className="row-action"
                            type="button"
                            aria-label={`Edit ${product.name}`}
                            onClick={() => {
                              setEditingProduct(product);
                              setDialogOpen(true);
                            }}
                          >
                            <Icon name="edit" size={17} />
                          </button>
                          <button
                            className="row-action row-action--delete"
                            type="button"
                            aria-label={`Delete ${product.name}`}
                            onClick={() => setProductToDelete(product)}
                          >
                            <Icon name="trash" size={17} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!loading && !loadError && filteredProducts.length === 0 && (
                <div className="empty-state">
                  <span className="empty-icon"><Icon name="search" size={21} /></span>
                  <h3>{search ? "No products found" : "No products yet"}</h3>
                  <p>
                    {search
                      ? "Try another product name or ID."
                      : "Your inventory is empty. Add a product to get started."}
                  </p>
                  {search && <button className="text-button" type="button" onClick={() => setSearch("")}>Clear search</button>}
                </div>
              )}
            </div>

            <div className="panel-footer">
              <span>
                <span className="footer-dot" />
                {loading
                  ? "Loading products…"
                  : loadError
                    ? "Backend connection failed"
                    : `Sorted by ${sortBy === "dateAdded" ? "date added" : sortBy === "totalPrice" ? "total price" : sortBy === "price" ? "price per unit" : "quantity"}, ${directionLabels[sortDirection].toLowerCase()}`}
              </span>
              <span>Values shown in INR</span>
            </div>
          </section>

          <footer className="page-footer">
            <span><Icon name="sparkle" size={15} /> Built for a simple store workflow</span>
            <span>Inventory connected to FastAPI</span>
          </footer>
        </div>
      </main>

      {notice && <div className="toast" role="status">{notice}</div>}
      <ProductDialog
        open={dialogOpen}
        product={editingProduct}
        onClose={closeProductDialog}
        onSave={saveProduct}
        products={products}
      />
      <DeleteProductDialog
        product={productToDelete}
        onClose={() => setProductToDelete(null)}
        onConfirm={deleteProduct}
      />
    </div>
  );
}
