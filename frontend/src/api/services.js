import axiosClient from './axiosClient';

export const authApi = {
  register: (payload) => axiosClient.post('/auth/register', payload).then((r) => r.data),
  login: (payload) => axiosClient.post('/auth/login', payload).then((r) => r.data),
  logout: () => axiosClient.post('/auth/logout').then((r) => r.data),
  me: () => axiosClient.get('/auth/me').then((r) => r.data),
};

export const categoryApi = {
  list: () => axiosClient.get('/categories').then((r) => r.data),
  create: (payload) => axiosClient.post('/categories', payload).then((r) => r.data),
  update: (id, payload) => axiosClient.put(`/categories/${id}`, payload).then((r) => r.data),
  remove: (id) => axiosClient.delete(`/categories/${id}`),
};

export const productApi = {
  list: (params = {}) => axiosClient.get('/products', { params }).then((r) => r.data),
  getById: (id) => axiosClient.get(`/products/${id}`).then((r) => r.data),
  create: (payload) => axiosClient.post('/products', payload).then((r) => r.data),
  update: (id, payload) => axiosClient.put(`/products/${id}`, payload).then((r) => r.data),
  remove: (id) => axiosClient.delete(`/products/${id}`),
};

export const cartApi = {
  get: () => axiosClient.get('/cart').then((r) => r.data),
  addItem: (productId, quantity) =>
    axiosClient.post('/cart/items', { productId, quantity }).then((r) => r.data),
  updateItem: (itemId, quantity) =>
    axiosClient.put(`/cart/items/${itemId}`, { quantity }).then((r) => r.data),
  removeItem: (itemId) => axiosClient.delete(`/cart/items/${itemId}`).then((r) => r.data),
  clear: () => axiosClient.delete('/cart'),
};

export const orderApi = {
  place: (payload) => axiosClient.post('/orders', payload).then((r) => r.data),
  myOrders: () => axiosClient.get('/orders/my').then((r) => r.data),
  getById: (id) => axiosClient.get(`/orders/${id}`).then((r) => r.data),
};

export const paymentApi = {
  initiate: (orderId) => axiosClient.post(`/payments/orders/${orderId}/initiate`).then((r) => r.data),
  verify: (payload) => axiosClient.post('/payments/verify', payload).then((r) => r.data),
};

export const adminApi = {
  dashboard: () => axiosClient.get('/admin/dashboard').then((r) => r.data),
  allOrders: () => axiosClient.get('/admin/orders').then((r) => r.data),
  updateOrderStatus: (orderId, status) =>
    axiosClient.put(`/admin/orders/${orderId}/status`, { status }).then((r) => r.data),
};
