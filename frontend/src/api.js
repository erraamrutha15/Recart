const BASE_URL = (
  import.meta.env.VITE_API_URL || ""
).trim().replace(/\/+$/, "");

if (!BASE_URL) {
  throw new Error("VITE_API_URL is missing");
}

// Centralized backend endpoints

export const API = {
  sync: "/users/sync",
  me: "/users/me",

  products: "/products",
  product: (id) => `/products/${id}`,
  myProducts: "/products/me",
  categories: "/categories",

  uploadSign: "/uploads/sign",

  cart: "/cart",
  cartItems: "/cart/items",
  cartItem: (id) => `/cart/items/${id}`,

  wishlist: "/wishlist",
  wishlistItems: "/wishlist/items",
  wishlistItem: (id) => `/wishlist/items/${id}`,

  addresses: "/addresses",
  address: (id) => `/addresses/${id}`,

  orders: "/orders",
  checkout: "/orders/checkout",
  sellerOrders: "/orders/seller",
  cancelOrder: (id) => `/orders/${id}/cancel`,
  orderStatus: (id) => `/orders/${id}/status`,

  offers: "/offers",
  offerAction: (id, action) => `/offers/${id}/${action}`,

  conversations: "/chat/conversations",

  messages: (id) =>
    `/chat/conversations/${id}/messages`,

  markRead: (id) =>
    `/chat/conversations/${id}/read`,

  chatAuthorize: "/chat/authorize",

  reviews: "/reviews",
  myReviews: "/reviews/me",

  productReviews: (id) =>
    `/reviews/products/${id}`,

  sellerReviews: (id) =>
    `/reviews/sellers/${id}`,

  review: (id) => `/reviews/${id}`,

  admin: (resource) => `/admin/${resource}`,
};

// General HTTP request

export async function apiRequest(
  path,
  {
    method = "GET",
    body,
    token,
    signal,
  } = {}
) {
  const headers = {
    Accept: "application/json",
  };

  if (body !== undefined) {
    headers["Content-Type"] =
      "application/json";
  }

  if (token) {
    headers.Authorization =
      `Bearer ${token}`;
  }

  let response;

  try {
    response = await fetch(
      `${BASE_URL}/api${path}`,

      {
        method,
        headers,

        credentials: "omit",

        signal,

        body:
          body === undefined
            ? undefined
            : JSON.stringify(body),
      }
    );
  } catch (error) {
    if (error.name === "AbortError") {
      throw error;
    }

    throw new Error(
      "Unable to connect to ReCart API. Check your backend server and VITE_API_URL."
    );
  }

  const text = await response.text();

  let result;

  try {
    result = text ? JSON.parse(text) : {};
  } catch {
    throw new Error(
      `Invalid API response (${response.status})`
    );
  }

  if (
    !response.ok ||
    result.success === false
  ) {
    const error = new Error(
      result.message ||
        `Request failed (${response.status})`
    );

    error.status = response.status;

    throw error;
  }

  return result;
}

// Response helpers

export function dataOf(response) {
  return response?.data ?? response ?? {};
}

export function rowsOf(response, key) {
  const data = dataOf(response);

  if (Array.isArray(data)) {
    return data;
  }

  return (
    data[key] ||
    data.items ||
    response?.[key] ||
    []
  );
}

export const idOf = (value) =>
  typeof value === "string"
    ? value
    : value?._id || value?.id || "";

export const money = (paise) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(paise || 0) / 100);

// Centralized product filters

export const productQuery = ({
  search,
  type,
  categoryId,
  page = 1,
}) => {
  const params = new URLSearchParams({
    page: String(page),
    limit: "12",
  });

  if (search) params.set("search", search);
  if (type) params.set("type", type);
  if (categoryId) {
    params.set("categoryId", categoryId);
  }

  return `${API.products}?${params}`;
};

// Signed Cloudinary image upload

export async function uploadProductImage(
  request,
  productId,
  file
) {
  if (!file.type.startsWith("image/")) {
    throw new Error("Select an image file");
  }

  if (file.size > 5 * 1024 * 1024) {
    throw new Error("Maximum image size is 5 MB");
  }

  const signed = dataOf(
    await request(API.uploadSign, {
      method: "POST",
      body: { productId },
    })
  );

  const cloudName =
    signed.cloudName ||
    signed.cloud_name;

  const apiKey =
    signed.apiKey ||
    signed.api_key;

  const params = signed.params || {
    timestamp: signed.timestamp,
    folder: signed.folder,
    public_id: signed.public_id ||
      signed.publicId,
  };

  if (
    !cloudName ||
    !apiKey ||
    !signed.signature
  ) {
    throw new Error(
      "Upload signature response is incomplete"
    );
  }

  const form = new FormData();

  form.append("file", file);
  form.append("api_key", apiKey);
  form.append("signature", signed.signature);

  Object.entries(params).forEach(
    ([key, value]) => {
      if (
        value !== undefined &&
        value !== null
      ) {
        form.append(key, String(value));
      }
    }
  );

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`,

    {
      method: "POST",
      body: form,
    }
  );

  const result = await response.json();

  if (!response.ok) {
    throw new Error(
      result.error?.message ||
        "Image upload failed"
    );
  }

  return {
    publicId: result.public_id,

    url: result.secure_url,
  };
}