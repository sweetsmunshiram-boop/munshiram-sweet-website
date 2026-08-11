/* =========================================================
   MUNSHIRAM SWEET & NAMKEEN
   CENTRAL DATA LAYER  (data.js)
   ---------------------------------------------------------
   This is the SINGLE source of truth for the whole app:
   - Products
   - Orders
   - Customers
   - Settings (website content)

   It mirrors the existing localStorage keys used by the site so
   we DON'T create duplicate data systems:

     munshiram_products   (products)
     munshiram_orders     (orders  — already used by script.js/order.js)
     munshiram_customers  (customers)
     munshiram_settings   (website content / settings)

   ⚠️ SECURITY / BACKEND NOTE:
   localStorage is a FRONTEND-ONLY convenience and is NOT secure
   for production. Each function below includes a comment showing
   exactly where a real backend API / database call should replace
   the localStorage logic later (e.g. Firebase, REST API, MySQL).
   ========================================================= */

'use strict';

/* ---------- Storage keys (clear, centralized) ---------- */
const MR_DATA = {
  products: 'munshiram_products',
  orders: 'munshiram_orders',
  customers: 'munshiram_customers',
  settings: 'munshiram_settings',
  updatedFlag: 'munshiram_orders_updated'
};

/* ---------- Categories ---------- */
const MR_CATEGORIES = [
  'Sweets',
  'Namkeen',
  'Bakery',
  'Snacks',
  'Dry Fruits',
  'Gift Hampers',
  'Beverages'
];

/* ---------- Order status workflow ---------- */
const MR_ORDER_STATUSES = [
  'ORDER PLACED',
  'ORDER CONFIRMED',
  'PREPARING',
  'READY FOR DELIVERY',
  'OUT FOR DELIVERY',
  'DELIVERED',
  'CANCELLED'
];

/* =========================================================
   SEED PRODUCTS
   ---------------------------------------------------------
   These are the SAME products already shown on the website.
   They are only written to localStorage on FIRST run so existing
   admin edits are never overwritten.
   ========================================================= */
const MR_SEED_PRODUCTS = [
  { id: 1, name: 'Kaju Katli', category: 'Sweets', img: 'bc/products/WhatsApp Image 2026-07-21 at 8.03.53 PM.jpeg', price: 560, discountPrice: 640, rating: 5, reviews: 128, desc: 'Royal diamond-cut cashew fudge, rich & melt-in-mouth.', badge: 'Bestseller', stock: 50, sku: 'SW-KAJ-001', available: true, featured: true },
  { id: 2, name: 'Besan Burfi', category: 'Sweets', img: 'bc/besan-burfi.jpg', price: 380, discountPrice: 440, rating: 5, reviews: 96, desc: 'Traditional gram flour burfi roasted in pure desi ghee.', badge: 'Premium', stock: 40, sku: 'SW-BES-002', available: true, featured: true },
  { id: 3, name: 'Dhora Burfi', category: 'Sweets', img: 'bc/dhora-burfi.jpg', price: 320, discountPrice: 0, rating: 4, reviews: 74, desc: 'A rich & creamy local delicacy, perfect for festivals.', badge: '', stock: 35, sku: 'SW-DHO-003', available: true, featured: false },
  { id: 4, name: 'Paneer Jalebi', category: 'Sweets', img: 'bc/paneer-jalebi.jpg', price: 450, discountPrice: 520, rating: 5, reviews: 110, desc: 'Crunchy saffron jalebi made from fresh cottage cheese.', badge: 'Bestseller', stock: 30, sku: 'SW-PAJ-004', available: true, featured: true },
  { id: 5, name: 'Royal Ghewar', category: 'Sweets', img: 'bc/ghewar.avif', price: 620, discountPrice: 720, rating: 5, reviews: 152, desc: 'Rajasthani royal ghewar topped with rabri & nuts.', badge: 'Premium', stock: 20, sku: 'SW-GHE-005', available: true, featured: true },
  { id: 6, name: 'Namkeen Mixture', category: 'Namkeen', img: 'bc/products/WhatsApp Image 2026-07-21 at 8.03.53 PM (1).jpeg', price: 240, discountPrice: 0, rating: 4, reviews: 88, desc: 'Crispy, spicy & perfectly seasoned traditional namkeen.', badge: '', stock: 60, sku: 'NK-MIX-006', available: true, featured: false },
  { id: 7, name: 'Dry Fruit Laddu', category: 'Dry Fruits', img: 'bc/products/WhatsApp Image 2026-07-21 at 8.03.54 PM (1).jpeg', price: 540, discountPrice: 600, rating: 5, reviews: 67, desc: 'Energy-rich laddu loaded with almonds, cashews & dates.', badge: 'Bestseller', stock: 25, sku: 'DF-LAD-007', available: true, featured: true },
  { id: 8, name: 'Gift Hamper Deluxe', category: 'Gift Hampers', img: 'bc/products/WhatsApp Image 2026-07-21 at 8.03.55 PM.jpeg', price: 1200, discountPrice: 1500, rating: 5, reviews: 43, desc: 'Premium assorted gift box, perfect for gifting.', badge: 'Gift', stock: 12, sku: 'GH-DLX-008', available: true, featured: true }
];

/* =========================================================
   PRODUCTS API
   ========================================================= */

// [BACKEND-READY] Replace body with: return fetch('/api/products').then(r=>r.json())
function getProducts() {
  let list = [];
  try {
    list = JSON.parse(localStorage.getItem(MR_DATA.products) || '[]');
  } catch (e) { list = []; }
  // Seed on first run only (never overwrite admin edits)
  if (!list.length) {
    list = MR_SEED_PRODUCTS;
    saveProducts(list, true);
  }
  return list;
}

// [BACKEND-READY] Replace body with: return fetch('/api/products/:id').then(r=>r.json())
function getProductById(id) {
  return getProducts().find((p) => String(p.id) === String(id)) || null;
}

// [BACKEND-READY] Replace body with: POST /api/products
function saveProducts(list, silent) {
  try {
    localStorage.setItem(MR_DATA.products, JSON.stringify(list));
    // Notify other tabs (website) that products changed so they re-render.
    localStorage.setItem('munshiram_products_updated', Date.now().toString());
    if (!silent && typeof window.mrProductsChanged === 'function') {
      window.mrProductsChanged(list);
    }
    return true;
  } catch (e) { return false; }
}

// Add or update a product (upsert by id). Returns the saved product.
// [BACKEND-READY] Replace body with: POST/PUT /api/products
function upsertProduct(product) {
  const list = getProducts();
  const idx = list.findIndex((p) => String(p.id) === String(product.id));
  if (idx !== -1) {
    list[idx] = { ...list[idx], ...product };
  } else {
    // Assign a new id (highest + 1) if none provided
    if (!product.id) {
      product.id = list.reduce((m, p) => Math.max(m, Number(p.id) || 0), 0) + 1;
    }
    list.push(product);
  }
  saveProducts(list);
  return product;
}

// Delete a product. Returns true if removed.
// [BACKEND-READY] Replace body with: DELETE /api/products/:id
function deleteProduct(id) {
  const list = getProducts().filter((p) => String(p.id) !== String(id));
  saveProducts(list);
  return true;
}

/* =========================================================
   ORDERS API
   ========================================================= */

// [BACKEND-READY] Replace body with: GET /api/orders
function getOrders() {
  try {
    return JSON.parse(localStorage.getItem(MR_DATA.orders) || '[]');
  } catch (e) { return []; }
}

// [BACKEND-READY] Replace body with: GET /api/orders/:id
function getOrderById(orderId) {
  return getOrders().find((o) => o.orderId === orderId) || null;
}

// Save an order (newest first). Public helper for the website.
// [BACKEND-READY] Replace body with: POST /api/orders
function saveOrder(order) {
  try {
    const orders = getOrders();
    orders.unshift(order);
    localStorage.setItem(MR_DATA.orders, JSON.stringify(orders));
    localStorage.setItem(MR_DATA.updatedFlag, Date.now().toString());
    // Upsert customer record derived from this order
    if (order.customer && order.customer.phone) {
      upsertCustomer({
        name: order.customer.name,
        phone: order.customer.phone,
        email: order.customer.email || '',
        address: order.customer.address || ''
      }, order);
    }
    return order;
  } catch (e) { return null; }
}

// Update an order's status (used by admin). Appends to statusHistory so the
// customer's MY ORDERS page shows the latest status + history.
// [BACKEND-READY] Replace body with: PATCH /api/orders/:id
function updateOrderStatus(orderId, newStatus) {
  const orders = getOrders();
  const order = orders.find((o) => o.orderId === orderId);
  if (!order) return null;
  order.status = newStatus;
  order.statusHistory = order.statusHistory || [];
  // Only push if different from last recorded status
  const last = order.statusHistory[order.statusHistory.length - 1];
  if (!last || last.status !== newStatus) {
    order.statusHistory.push({ status: newStatus, at: new Date().toISOString() });
  }
  localStorage.setItem(MR_DATA.orders, JSON.stringify(orders));
  localStorage.setItem(MR_DATA.updatedFlag, Date.now().toString());
  return order;
}

// Delete an order (admin). Returns true if removed.
// [BACKEND-READY] Replace body with: DELETE /api/orders/:id
function deleteOrder(orderId) {
  const orders = getOrders().filter((o) => o.orderId !== orderId);
  localStorage.setItem(MR_DATA.orders, JSON.stringify(orders));
  localStorage.setItem(MR_DATA.updatedFlag, Date.now().toString());
  return true;
}

/* =========================================================
   CUSTOMERS API
   ========================================================= */

// [BACKEND-READY] Replace body with: GET /api/customers
function getCustomers() {
  try {
    return JSON.parse(localStorage.getItem(MR_DATA.customers) || '[]');
  } catch (e) { return []; }
}

// Build/update a customer from an order. Recomputes totals + last order.
// [BACKEND-READY] Replace body with: POST/PUT /api/customers
function upsertCustomer(customer, order) {
  const list = getCustomers();
  const phone = String(customer.phone || '');
  let existing = list.find((c) => String(c.phone) === phone);
  const orderCount = order ? 1 : 0;
  const orderTotal = order ? (order.total || 0) : 0;

  if (existing) {
    existing.name = customer.name || existing.name;
    existing.email = customer.email || existing.email;
    existing.address = customer.address || existing.address;
    existing.totalOrders = (existing.totalOrders || 0) + orderCount;
    existing.totalSpent = (existing.totalSpent || 0) + orderTotal;
    existing.lastOrder = order ? order.createdAt : existing.lastOrder;
    existing.updatedAt = new Date().toISOString();
  } else {
    existing = {
      id: list.length + 1,
      name: customer.name || 'Unknown',
      phone: phone,
      email: customer.email || '',
      address: customer.address || '',
      totalOrders: orderCount,
      totalSpent: orderTotal,
      lastOrder: order ? order.createdAt : null,
      status: 'Active',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    list.push(existing);
  }
  localStorage.setItem(MR_DATA.customers, JSON.stringify(list));
  return existing;
}

// Rebuild customer list from scratch based on all orders.
// Useful for admins who added orders before the customer feature existed.
function rebuildCustomers() {
  const orders = getOrders();
  // Reset and re-derive
  localStorage.setItem(MR_DATA.customers, '[]');
  orders.forEach((o) => {
    if (o.customer && o.customer.phone) {
      upsertCustomer(o.customer, o);
    } else if (o.name && o.phone) {
      upsertCustomer({ name: o.name, phone: o.phone, address: o.address || '' }, o);
    }
  });
  return getCustomers();
}

/* =========================================================
   SETTINGS / WEBSITE CONTENT
   ========================================================= */
const MR_DEFAULT_SETTINGS = {
  shopName: 'MunshiRam Sweet & Namkeen',
  tagline: 'Premium Indian Sweets · Namkeen · Bakery · Dry Fruits',
  phone: '+919958962309',
  whatsapp: '919958962309',
  email: 'orders@munshiramsweets.com',
  address: 'Main Market Road, Your City, State – 000000',
  hours: 'Open Daily: 8:00 AM – 10:00 PM',
  deliveryCharge: 0,
  discountRate: 0,
  taxRate: 0,
  estimatedDeliveryDays: 2
};

// [BACKEND-READY] Replace body with: GET /api/settings
function getSettings() {
  try {
    const s = JSON.parse(localStorage.getItem(MR_DATA.settings) || 'null');
    return s ? { ...MR_DEFAULT_SETTINGS, ...s } : MR_DEFAULT_SETTINGS;
  } catch (e) { return MR_DEFAULT_SETTINGS; }
}

// [BACKEND-READY] Replace body with: PUT /api/settings
function saveSettings(settings) {
  try {
    localStorage.setItem(MR_DATA.settings, JSON.stringify({ ...getSettings(), ...settings }));
    return true;
  } catch (e) { return false; }
}

/* =========================================================
   ADMIN AUTH (Frontend demo only — NOT SECURE)
   =========================================================
   ⚠️ IMPORTANT: This is a frontend-only demo login.
   In production, replace with a real backend auth (Firebase Auth,
   JWT, session) protected by server-side rules. Credentials are
   stored in localStorage ONLY so the owner can demo the panel.
   ========================================================= */
const MR_DEFAULT_ADMIN = { email: 'admin@munshiramsweets.com', password: 'admin123' };

function getAdminCreds() {
  try {
    const c = JSON.parse(localStorage.getItem('munshiram_admin') || 'null');
    return c || MR_DEFAULT_ADMIN;
  } catch (e) { return MR_DEFAULT_ADMIN; }
}

function saveAdminCreds(email, password) {
  // Never store real credentials in frontend for production.
  localStorage.setItem('munshiram_admin', JSON.stringify({ email, password }));
}

function adminLogin(email, password) {
  const c = getAdminCreds();
  if (email === c.email && password === c.password) {
    localStorage.setItem('munshiram_admin_session', '1');
    return true;
  }
  return false;
}

function adminLogout() {
  localStorage.removeItem('munshiram_admin_session');
}

function isAdminLoggedIn() {
  return localStorage.getItem('munshiram_admin_session') === '1';
}

/* =========================================================
   UTILITIES
   ========================================================= */
function mrFormatMoney(n) {
  return '₹' + Number(n || 0).toLocaleString('en-IN');
}

function mrFormatDate(iso) {
  if (!iso) return '-';
  const d = new Date(iso);
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) +
    ', ' + d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
}

// Expose for use across website + admin scripts
window.MR = {
  categories: MR_CATEGORIES,
  orderStatuses: MR_ORDER_STATUSES,
  getProducts, getProductById, saveProducts, upsertProduct, deleteProduct,
  getOrders, getOrderById, saveOrder, updateOrderStatus, deleteOrder,
  getCustomers, upsertCustomer, rebuildCustomers,
  getSettings, saveSettings,
  getAdminCreds, saveAdminCreds, adminLogin, adminLogout, isAdminLoggedIn,
  formatMoney: mrFormatMoney, formatDate: mrFormatDate
};
