const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

/**
 * Normalizes an image path/URL to an absolute URL.
 * Supports relative backend paths (/uploads/products/...), CDN links, or external URLs.
 */
export const getImageUrl = (url) => {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) return url;
  const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
  const backendBase = apiBase.replace(/\/api\/?$/, '').replace(/\/+$/, '');
  const cleanPath = url.replace(/^\/+/, '');
  return `${backendBase}/${cleanPath}`;
};

/**
 * Helper function for HTTP requests to the backend API
 */
async function fetchAPI(endpoint, options = {}) {
  const { headers = {}, ...customOptions } = options;

  const defaultHeaders = {
    'Content-Type': 'application/json',
  };

  // Attach token if present in localStorage
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('droplink_token');
    if (token) {
      defaultHeaders['Authorization'] = `Bearer ${token}`;
    }
  }

  const config = {
    ...customOptions,
    headers: {
      ...defaultHeaders,
      ...headers,
    },
  };

  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, config);
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'API request failed');
    }

    return data;
  } catch (error) {
    console.error(`API Error [${endpoint}]:`, error.message);
    throw error;
  }
}

export const authService = {
  login: (email, password, expectedRole) => {
    return fetchAPI('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password, ...(expectedRole ? { expectedRole } : {}) }),
    });
  },
  register: (userData) => {
    return fetchAPI('/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData),
    });
  },
  getProfile: () => {
    return fetchAPI('/auth/me');
  },
  updateProfile: (profileData) => {
    return fetchAPI('/auth/me', {
      method: 'PUT',
      body: JSON.stringify(profileData),
    });
  },
  changePassword: (currentPassword, newPassword) => {
    return fetchAPI('/auth/password', {
      method: 'PATCH',
      body: JSON.stringify({ currentPassword, newPassword }),
    });
  },
  getDemoAccounts: () => {
    return fetchAPI('/auth/demo-accounts');
  },
};

export const supplierService = {
  getMyProfile: () => fetchAPI('/suppliers/me'),
  getDashboard: () => fetchAPI('/suppliers/me/dashboard'),
  onboard: (data) =>
    fetchAPI('/suppliers/onboard', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  updateMyProfile: (data) =>
    fetchAPI('/suppliers/me', {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
};

export const adminService = {
  getUsers: (role) => {
    return fetchAPI(`/admin/users${role ? `?role=${role}` : ''}`);
  },
  createAdmin: (adminData) => {
    return fetchAPI('/admin/create-admin', {
      method: 'POST',
      body: JSON.stringify(adminData),
    });
  },
  verifySupplier: (id, isVerified, status) => {
    return fetchAPI(`/admin/users/${id}/verify-supplier`, {
      method: 'PATCH',
      body: JSON.stringify({ isVerified, status }),
    });
  },
  updateRole: (id, role) => {
    return fetchAPI(`/admin/users/${id}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    });
  },
  getStats: () => {
    return fetchAPI('/admin/stats');
  },
};

export const productService = {
  /** Fetch all products with filter/pagination options */
  getProducts: (params = {}) => {
    const queryString = new URLSearchParams(params).toString();
    return fetchAPI(`/products${queryString ? `?${queryString}` : ''}`);
  },

  /** Get single product by ID or Slug */
  getProductByIdOrSlug: (idOrSlug) => {
    return fetchAPI(`/products/${idOrSlug}`);
  },

  /** Get current supplier's products */
  getMyProducts: (params = {}) => {
    const queryString = new URLSearchParams(params).toString();
    return fetchAPI(`/products/supplier/my-products${queryString ? `?${queryString}` : ''}`);
  },

  /** Create a new product */
  createProduct: (productData) => {
    return fetchAPI('/products', {
      method: 'POST',
      body: JSON.stringify(productData),
    });
  },

  /** Update an existing product */
  updateProduct: (id, productData) => {
    return fetchAPI(`/products/${id}`, {
      method: 'PUT',
      body: JSON.stringify(productData),
    });
  },

  /** Quick update product stock */
  updateStock: (id, stock, operation = 'set') => {
    return fetchAPI(`/products/${id}/stock`, {
      method: 'PATCH',
      body: JSON.stringify({ stock, operation }),
    });
  },

  /** Admin approve/reject product */
  updateApproval: (id, isApproved) => {
    return fetchAPI(`/products/${id}/approval`, {
      method: 'PATCH',
      body: JSON.stringify({ isApproved }),
    });
  },

  /** Delete a product */
  deleteProduct: (id) => {
    return fetchAPI(`/products/${id}`, {
      method: 'DELETE',
    });
  },

  /** Submit or update a rating & review for a product */
  rateProduct: (id, rating, comment = '') => {
    return fetchAPI(`/products/${id}/reviews`, {
      method: 'POST',
      body: JSON.stringify({ rating, comment }),
    });
  },

  /** Delete current user's rating/review on a product */
  deleteReview: (id, reviewId) => {
    const query = reviewId ? `?reviewId=${encodeURIComponent(reviewId)}` : '';
    return fetchAPI(`/products/${id}/reviews${query}`, {
      method: 'DELETE',
    });
  },

  /** Upload a product image file */
  uploadImage: async (file) => {
    const formData = new FormData();
    formData.append('image', file);

    const token = typeof window !== 'undefined' ? localStorage.getItem('droplink_token') : null;
    const response = await fetch(`${API_BASE_URL}/products/upload-image`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData,
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.message || 'Image upload failed');
    }
    return data;
  },
};

export const orderService = {
  /** Place a new dropshipping order */
  createOrder: (orderData) => {
    return fetchAPI('/orders', {
      method: 'POST',
      body: JSON.stringify(orderData),
    });
  },

  /** Fetch orders scoped to current user role */
  getOrders: (params = {}) => {
    const queryString = new URLSearchParams(params).toString();
    return fetchAPI(`/orders${queryString ? `?${queryString}` : ''}`);
  },

  /** Get single order by ID or orderNumber */
  getOrderById: (id) => {
    return fetchAPI(`/orders/${id}`);
  },

  /** Update order status and optional tracking/carrier */
  updateOrderStatus: (id, payload) => {
    return fetchAPI(`/orders/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },
};

export const cartService = {
  /** Get authenticated user's cart */
  getCart: () => {
    return fetchAPI('/cart');
  },

  /** Add product to cart */
  addItem: (productId, quantity = 1) => {
    return fetchAPI('/cart/items', {
      method: 'POST',
      body: JSON.stringify({ productId, quantity }),
    });
  },

  /** Update cart item quantity */
  updateQuantity: (productId, quantity) => {
    return fetchAPI(`/cart/items/${productId}`, {
      method: 'PATCH',
      body: JSON.stringify({ quantity }),
    });
  },

  /** Remove item from cart */
  removeItem: (productId) => {
    return fetchAPI(`/cart/items/${productId}`, {
      method: 'DELETE',
    });
  },

  /** Clear entire cart */
  clearCart: () => {
    return fetchAPI('/cart', {
      method: 'DELETE',
    });
  },

  /** Checkout cart and create an order */
  checkout: (payload) => {
    return fetchAPI('/cart/checkout', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};
