/* =========================================================
   ORDER PAGE LOGIC (order.js)
   - Renders selectable products
   - Manages selected items & quantities
   - Submits order to Firebase Firestore
   - Sends order details to WhatsApp (optional)
   ========================================================= */

'use strict';

/* WhatsApp store number (international format, no +) */
const STORE_WHATSAPP = '919958962309';

/* Product catalog (CENTRAL source of truth via data.js -> window.MR).
   This keeps the order page in sync with the admin panel & main site. */
const orderProducts = (window.MR && window.MR.getProducts)
  ? window.MR.getProducts().map(p => ({ id: p.id, name: p.name, img: p.img, price: p.price }))
  : [];

/* Selected items: { id: qty } */
let selected = {};

/* DOM */
const grid = document.getElementById('orderProductsGrid');
const summaryItems = document.getElementById('summaryItems');
const summaryTotal = document.getElementById('summaryTotal');
const orderForm = document.getElementById('orderForm');
const orderFormNote = document.getElementById('orderFormNote');
const placeOrderBtn = document.getElementById('placeOrderBtn');
const toast = document.getElementById('toast');
const successModal = document.getElementById('orderSuccess');
const osOrderId = document.getElementById('osOrderId');

/* ---------- Render products ---------- */
function renderItems() {
  grid.innerHTML = orderProducts.map((p, i) => `
    <div class="order-item ${selected[p.id] ? 'selected' : ''}" data-id="${p.id}">
      <img src="${p.img}" alt="${p.name}" />
      <div class="order-item-info">
        <h4>${p.name}</h4>
        <div class="oi-price">₹${p.price}<span style="font-size:0.8rem;color:var(--text-light)">/kg</span></div>
        <div class="order-item-actions">
          ${selected[p.id] ? `
            <button class="oi-btn" data-act="minus" data-id="${p.id}">−</button>
            <span class="oi-qty">${selected[p.id]}</span>
            <button class="oi-btn" data-act="plus" data-id="${p.id}">+</button>
          ` : `
            <button class="oi-add" data-act="add" data-id="${p.id}">+ Add</button>
          `}
        </div>
      </div>
    </div>
  `).join('');
  renderSummary();
}

/* ---------- Summary ---------- */
function renderSummary() {
  const ids = Object.keys(selected).filter(id => selected[id] > 0);
  if (ids.length === 0) {
    summaryItems.innerHTML = '<p class="summary-empty">No items selected yet. Add items to place an order.</p>';
    summaryTotal.textContent = '₹0';
    return;
  }
  let total = 0;
  summaryItems.innerHTML = ids.map(id => {
    const p = orderProducts.find(x => x.id == id);
    const qty = selected[id];
    total += p.price * qty;
    return `<div class="summary-item">
      <span class="si-name">${p.name}</span>
      <span class="si-qty">${qty} kg &nbsp; ₹${(p.price * qty).toLocaleString('en-IN')}</span>
    </div>`;
  }).join('');
  summaryTotal.textContent = '₹' + total.toLocaleString('en-IN');
}

/* ---------- Quantity update ---------- */
function updateQty(id, act) {
  id = +id;
  if (act === 'add') selected[id] = (selected[id] || 0) + 1;
  else if (act === 'plus') selected[id] = (selected[id] || 0) + 1;
  else if (act === 'minus') {
    selected[id] = (selected[id] || 0) - 1;
    if (selected[id] <= 0) delete selected[id];
  }
  renderItems();
}

/* ---------- Toast ---------- */
let toastTimer;
function showToast(msg) {
  toast.textContent = msg;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2500);
}

/* ---------- Generate order ID ---------- */
function genOrderId() {
  return 'MR' + Date.now().toString().slice(-6);
}

/* ---------- Local demo storage (no Firebase needed) ---------- */
const LOCAL_ORDERS_KEY = 'munshiram_orders';
function saveOrderLocally(order) {
  try {
    const id = order.orderId + '-' + Date.now().toString(36);
    order._id = id;
    const stored = JSON.parse(localStorage.getItem(LOCAL_ORDERS_KEY) || '[]');
    stored.unshift(order);
    localStorage.setItem(LOCAL_ORDERS_KEY, JSON.stringify(stored));
    // Notify panel (if open in another tab) to refresh instantly.
    localStorage.setItem('munshiram_orders_updated', Date.now().toString());
    console.log('Order saved to localStorage ✅');
  } catch (err) {
    console.error('Local save failed:', err);
  }
}

/* ---------- WhatsApp message ---------- */
function whatsappMessage(order) {
  const c = order.customer || {};
  const lines = order.items.map(it => `• ${it.name} - ${it.qty} kg`);
  const msg = [
    `*NEW ORDER ${order.orderId}*`,
    `Name: ${c.name}`,
    `Phone: ${c.phone}`,
    `Address: ${c.address}`,
    `Payment: ${order.payment ? order.payment.method : 'COD'}`,
    `Note: ${order.note || 'N/A'}`,
    ``,
    `*Items:*`,
    ...lines,
    ``,
    `*Total: ₹${order.total.toLocaleString('en-IN')}*`
  ].join('\n');
  return encodeURIComponent(msg);
}

/* ---------- Submit order ---------- */
async function submitOrder(e) {
  e.preventDefault();

  const name = document.getElementById('custName').value.trim();
  const phone = document.getElementById('custPhone').value.trim();
  const address = document.getElementById('custAddress').value.trim();
  const payment = document.getElementById('custPayment').value;
  const note = document.getElementById('custNote').value.trim();

  const ids = Object.keys(selected).filter(id => selected[id] > 0);
  if (ids.length === 0) {
    orderFormNote.textContent = '❌ Please select at least one item.';
    orderFormNote.style.color = 'red';
    return;
  }
  if (!name || !phone || !address) {
    orderFormNote.textContent = '❌ Please fill all required fields.';
    orderFormNote.style.color = 'red';
    return;
  }

const items = ids.map(id => {
    const p = orderProducts.find(x => x.id == id);
    return { id: p.id, name: p.name, img: p.img, price: p.price, qty: selected[id] };
  });
  const subtotal = items.reduce((s, it) => s + it.price * it.qty, 0);

  // UNIFIED order shape so the admin panel & My Orders page read it correctly.
  const now = new Date().toISOString();
  const order = {
    orderId: genOrderId(),
    customer: { name, phone, address, email: '', city: '', state: '', pincode: '' },
    items,
    subtotal,
    deliveryCharge: 0,
    discount: 0,
    tax: 0,
    total: subtotal,
    payment: { method: payment, status: 'Pending', transactionId: '' },
    delivery: { method: 'Standard Delivery', expectedDate: new Date(Date.now() + 2*24*60*60*1000).toISOString() },
    note,
    status: 'ORDER PLACED',
    createdAt: now,
    statusHistory: [{ status: 'ORDER PLACED', at: now }]
  };

  placeOrderBtn.disabled = true;
  placeOrderBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Placing...';

  try {
    // Save to Firebase (if configured)
    if (firebase && firebaseConfig && firebaseConfig.apiKey && !firebaseConfig.apiKey.includes('PASTE_')) {
      if (!firebase.apps.length) firebase.initializeApp(firebaseConfig);
      const db = firebase.firestore();
      const ref = await db.collection('orders').add(order);
      order._id = ref.id;
      console.log('Order saved to Firebase ✅');
    } else {
      // FREE DEMO MODE: Save to the CENTRAL data layer (data.js) so the
      // admin panel & My Orders page see it instantly (same browser).
      console.warn('Firebase not configured. Using localStorage demo storage + WhatsApp.');
      if (window.MR && window.MR.saveOrder) {
        window.MR.saveOrder(order);
      } else {
        saveOrderLocally(order);
      }
    }

    // Open WhatsApp with order details
    window.open(`https://wa.me/${STORE_WHATSAPP}?text=${whatsappMessage(order)}`, '_blank');

    // Show success
    osOrderId.textContent = order.orderId;
    successModal.classList.add('open');
    selected = {};
    renderItems();
    orderForm.reset();
  } catch (err) {
    console.error('Order error:', err);
    orderFormNote.textContent = '❌ Could not place order. Please try again.';
    orderFormNote.style.color = 'red';
  } finally {
    placeOrderBtn.disabled = false;
    placeOrderBtn.innerHTML = '<i class="fas fa-check-circle"></i> Place Order';
    orderFormNote.textContent = '';
  }
}

/* ---------- Init ---------- */
document.addEventListener('DOMContentLoaded', () => {
  renderItems();

  // Click delegation
  grid.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-act]');
    if (!btn) return;
    updateQty(btn.dataset.id, btn.dataset.act);
  });

  orderForm.addEventListener('submit', submitOrder);

  document.getElementById('osContinue').addEventListener('click', () => {
    successModal.classList.remove('open');
    window.location.href = 'order.html';
  });

  // Hamburger
  const hamburger = document.getElementById('hamburger');
  const mobileMenu = document.getElementById('mobileMenu');
  hamburger.addEventListener('click', () => {
    hamburger.classList.toggle('active');
    mobileMenu.classList.toggle('open');
  });
  mobileMenu.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
    hamburger.classList.remove('active');
    mobileMenu.classList.remove('open');
  }));

  document.getElementById('year').textContent = new Date().getFullYear();
});
