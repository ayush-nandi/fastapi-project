const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "http://localhost:8000").replace(/\/+$/, "");

async function request(path, options = {}) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers: {
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...options.headers,
      },
    });
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error(
        `Could not connect to ${API_BASE_URL}. Start the FastAPI server and check its CORS settings.`,
      );
    }
    throw error;
  }

  if (!response.ok) {
    const body = await response.text();
    let message = body;
    try {
      const payload = JSON.parse(body);
      if (typeof payload.detail === "string") message = payload.detail;
    } catch {
      message = body;
    }
    throw new Error(message || `Request failed with status ${response.status}.`);
  }

  if (response.status === 204) return null;
  return response.json();
}

const encodeProduct = (product) => JSON.stringify({
  product_id: product.productId,
  name: product.name,
  price: product.price,
  quantity: product.quantity,
  date_added: product.dateAdded,
});

export const productsApi = {
  list: (signal) => request("/products", { signal }),
  create: (product) => request("/product", { method: "POST", body: encodeProduct(product) }),
  update: (id, product) => request(`/product/${encodeURIComponent(id)}`, {
    method: "PUT",
    body: encodeProduct(product),
  }),
  remove: (id) => request(`/product/${encodeURIComponent(id)}`, { method: "DELETE" }),
};
