/* ============================================================
   STOP SHOP AUTOMOTIVE — Frontend Logic
   ============================================================ */

//const API_URL = 'https://script.google.com/macros/s/AKfycbzvjeHXC9T8BvxcLsDfunEEnODbj87EAJGnDjGDO_Bw2mZYj-39nUzTTGrvFsJcR_lJPA/exec';
//const API_URL = 'https://script.google.com/macros/s/AKfycbzAzsPIU3moJtntXbN3oma4iH-0BA4bMVvTAiAsSE_E8CP8YWCVzuGW7zM6INbDRGVNZA/exec';
const API_URL = 'https://script.google.com/macros/s/AKfycbwksYF4Tn8ZRJH_FP7ia_xIGT7nTNaMl7oJ_1dENuiCj4MnpY8cY5AxiSh3Cq4jlG1QbA/exec';
// ── State ────────────────────────────────────────────────────
let cart            = [];
let currentVehicle  = '';
let currentVariant  = '';
let publicConfig    = {};

// ── Helpers ──────────────────────────────────────────────────
function fmt(amount) {
  return 'R' + Math.round(amount).toLocaleString('en-ZA');
}

function show(id)  { document.getElementById(id).classList.remove('hidden'); }
function hide(id)  { document.getElementById(id).classList.add('hidden'); }

async function apiFetch(params) {
  const url = API_URL + '?' + new URLSearchParams(params);
  const res  = await fetch(url);
  return res.json();
}

// ── Init ─────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  loadConfig();
  loadMakes();
  bindEvents();
});

// ── Config ───────────────────────────────────────────────────
async function loadConfig() {
  try {
    const data = await apiFetch({ action: 'getConfig' });
    if (!data.success) return;

    publicConfig = data;

    // Header
    const version = document.getElementById('price-version');
    if (version) version.textContent = 'Prices valid as of: ' + data.price_list_version;

    // Payment section
    setText('pay-bank',    data.bank_name     || '—');
    setText('pay-account', data.account_number || 'To be confirmed');
    setText('pay-type',    data.account_type  || '—');
    setText('pay-branch',  data.branch_code   || 'To be confirmed');

    const refFormat = data.payment_reference_format || 'Your Name + "StopShop"';
    setText('pay-ref', refFormat);

    // WhatsApp links
    const waNumber  = String(data.contact_whatsapp).replace(/\D/g, '');
    const waBaseUrl = 'https://wa.me/' + waNumber;
    setWhatsApp('pay-whatsapp',        waBaseUrl, '+' + waNumber);
    setWhatsApp('footer-whatsapp',     waBaseUrl, 'WhatsApp Us');
    setWhatsApp('confirmation-whatsapp', waBaseUrl + '?text=Hi%2C+here+is+my+proof+of+payment+for+my+Stop+Shop+order.', null);
    const notListedLink = document.getElementById('not-listed-link');
    if (notListedLink) notListedLink.href = waBaseUrl + '?text=Hi%2C+my+vehicle+is+not+listed+on+the+Stop+Shop+site.+Can+you+help+me+with+a+quote%3F';

    // Footer
    setText('footer-address', data.collection_address || '');

  } catch (e) {
    console.error('Config load failed:', e);
  }
}

function setText(id, text) {
  const el = document.getElementById(id);
  if (el) el.textContent = text;
}

function setWhatsApp(id, href, label) {
  const el = document.getElementById(id);
  if (!el) return;
  el.href = href;
  if (label) el.textContent = label;
}

// ── Vehicle selector ─────────────────────────────────────────
async function loadMakes() {
  const sel  = document.getElementById('make-select');
  const data = await apiFetch({ action: 'getMakes' });

  sel.innerHTML = '<option value="">Select make</option>';

  if (data.success && data.makes.length > 0) {
    data.makes.forEach(make => {
      sel.insertAdjacentHTML('beforeend', `<option value="${make}">${make}</option>`);
    });
    sel.disabled = false;
  } else {
    sel.innerHTML = '<option value="">No vehicles loaded yet</option>';
  }
}

async function onMakeChange() {
  const make        = document.getElementById('make-select').value;
  const modelSel    = document.getElementById('model-select');
  const variantSel  = document.getElementById('variant-select');
  const yearSel     = document.getElementById('year-select');

  modelSel.innerHTML   = '<option value="">Loading...</option>';
  modelSel.disabled    = true;
  variantSel.innerHTML = '<option value="">Select model first</option>';
  variantSel.disabled  = true;
  yearSel.innerHTML    = '<option value="">Select variant first</option>';
  yearSel.disabled     = true;
  document.getElementById('find-parts-btn').disabled = true;

  if (!make) return;

  const data = await apiFetch({ action: 'getModels', make });

  modelSel.innerHTML = '<option value="">Select model</option>';
  if (data.success) {
    data.models.forEach(m => {
      modelSel.insertAdjacentHTML('beforeend', `<option value="${m}">${m}</option>`);
    });
    modelSel.disabled = false;
  }
}

async function onModelChange() {
  const make       = document.getElementById('make-select').value;
  const model      = document.getElementById('model-select').value;
  const variantSel = document.getElementById('variant-select');
  const yearSel    = document.getElementById('year-select');

  variantSel.innerHTML = '<option value="">Loading...</option>';
  variantSel.disabled  = true;
  yearSel.innerHTML    = '<option value="">Select variant first</option>';
  yearSel.disabled     = true;
  document.getElementById('find-parts-btn').disabled = true;

  if (!make || !model) return;

  const data = await apiFetch({ action: 'getVariants', make, model });

  variantSel.innerHTML = '<option value="">Select variant</option>';
  if (data.success) {
    data.variants.forEach(v => {
      const yearRange = v.years.length
        ? ` (${Math.min(...v.years)}–${Math.max(...v.years)})`
        : '';
      variantSel.insertAdjacentHTML('beforeend',
        `<option value="${escapeAttr(v.name)}">${v.name}${yearRange}</option>`);
    });
    variantSel.disabled = false;
  }
}

async function onVariantChange() {
  const make       = document.getElementById('make-select').value;
  const model      = document.getElementById('model-select').value;
  const variant    = document.getElementById('variant-select').value;
  const yearSel    = document.getElementById('year-select');

  yearSel.innerHTML = '<option value="">Loading...</option>';
  yearSel.disabled  = true;
  document.getElementById('find-parts-btn').disabled = true;

  if (!make || !model || !variant) return;

  const data = await apiFetch({ action: 'getYears', make, model, variant });

  yearSel.innerHTML = '<option value="">Select year</option>';
  if (data.success) {
    data.years.sort((a, b) => b - a).forEach(y => {
      yearSel.insertAdjacentHTML('beforeend', `<option value="${y}">${y}</option>`);
    });
    yearSel.disabled = false;
  }
}

function onYearChange() {
  const year = document.getElementById('year-select').value;
  document.getElementById('find-parts-btn').disabled = !year;
}

// ── Parts search ─────────────────────────────────────────────
async function findParts() {
  const make    = document.getElementById('make-select').value;
  const model   = document.getElementById('model-select').value;
  const variant = document.getElementById('variant-select').value;
  const year    = document.getElementById('year-select').value;

  if (!make || !model || !variant || !year) return;

  currentVariant = variant;
  currentVehicle = `${make} ${model} ${year}`;

  show('section-parts');
  show('parts-loading');
  hide('parts-results');
  document.getElementById('parts-vehicle-title').textContent = `${make} ${model} — ${variant} — ${year}`;
  document.getElementById('parts-results').innerHTML = '';

  document.getElementById('parts-vehicle-title').scrollIntoView({ behavior: 'smooth', block: 'start' });

  const data = await apiFetch({ action: 'getParts', make, model, variant, year });

  hide('parts-loading');
  show('parts-results');
  renderParts(data);
}

function renderParts(data) {
  const container = document.getElementById('parts-results');

  if (!data.success) {
    // Vehicle not found — show fallback
    const msg = publicConfig.fallback_message || 'Vehicle not found — WhatsApp us for a quote.';
    const waNumber = String(publicConfig.contact_whatsapp || '').replace(/\D/g, '');
    container.innerHTML = `
      <div class="fallback">
        <p>${msg}</p>
        <a class="btn btn--whatsapp" href="https://wa.me/${waNumber}" target="_blank" rel="noopener">
          WhatsApp Us
        </a>
      </div>`;
    return;
  }

  const positions = Object.keys(data.parts);
  if (positions.length === 0) {
    container.innerHTML = '<p style="color:var(--color-text-sub);padding:16px 0">No parts found for this vehicle.</p>';
    return;
  }

  const positionLabels = {
    front_pads:   'Front Brake Pads',
    rear_pads:    'Rear Brake Pads',
    front_discs:  'Front Brake Discs',
    rear_discs:   'Rear Brake Discs',
    front_shoes:  'Front Brake Shoes',
    rear_shoes:   'Rear Brake Shoes',
    brake_kit:    'Brake Kit',
  };

  let html = '';
  positions.forEach(pos => {
    const parts = data.parts[pos];
    if (!parts || parts.length === 0) return;

    const label = positionLabels[pos] || pos.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());

    html += `<div class="position-group"><div class="position-title">${label}</div>`;

    parts.forEach(part => {
      if (part.tba) {
        const waNumber = String(publicConfig.contact_whatsapp || '').replace(/\D/g, '');
        html += `
          <div class="part-item">
            <div class="part-info">
              <div class="part-grade">${part.grade}</div>
              <div class="part-code">${part.ebc_number}</div>
            </div>
            <div class="part-pricing">
              <div class="part-tba">Price on Request</div>
              <a class="btn btn--whatsapp btn--small" href="https://wa.me/${waNumber}" target="_blank" rel="noopener" style="margin-top:6px">
                WhatsApp
              </a>
            </div>
          </div>`;
      } else {
        const saving = part.srp_incl_vat - part.price_incl_vat;
        html += `
          <div class="part-item">
            <div class="part-info">
              <div class="part-grade">${part.grade}</div>
              <div class="part-code">${part.ebc_number}</div>
              ${saving > 0 ? `<div class="part-saving">Save ${fmt(saving)} vs retail</div>` : ''}
            </div>
            <div class="part-pricing">
              ${part.srp_incl_vat ? `<div class="part-srp">${fmt(part.srp_incl_vat)}</div>` : ''}
              <div class="part-price">${fmt(part.price_incl_vat)}</div>
            </div>
            <button class="btn btn--primary btn--small" onclick="addToCart('${part.ebc_number}', '${escapeAttr(part.grade)}', ${part.price_incl_vat}, '${escapeAttr(part.description || '')}')">
              Add
            </button>
          </div>`;
      }
    });

    html += '</div>';
  });

  container.innerHTML = html;
}

function escapeAttr(str) {
  return String(str).replace(/'/g, "\\'").replace(/"/g, '&quot;');
}

// ── Cart ─────────────────────────────────────────────────────
function addToCart(ebcNumber, grade, priceInclVat, description) {
  const existing = cart.find(i => i.ebc_number === ebcNumber);
  if (existing) {
    existing.qty++;
  } else {
    cart.push({ ebc_number: ebcNumber, grade, description: description || '', price: priceInclVat, qty: 1 });
  }
  updateCartDisplay();
  showOrderSections();
}

function updateQty(ebcNumber, delta) {
  const item = cart.find(i => i.ebc_number === ebcNumber);
  if (!item) return;
  item.qty += delta;
  if (item.qty <= 0) {
    cart = cart.filter(i => i.ebc_number !== ebcNumber);
  }
  updateCartDisplay();
  if (cart.length === 0) hideOrderSections();
}

function removeFromCart(ebcNumber) {
  cart = cart.filter(i => i.ebc_number !== ebcNumber);
  updateCartDisplay();
  if (cart.length === 0) hideOrderSections();
}

function updateCartDisplay() {
  const container = document.getElementById('cart-items');
  if (cart.length === 0) {
    container.innerHTML = '';
    updateTotals(0);
    updateStickyCart(0, 0);
    return;
  }

  let html = '';
  cart.forEach(item => {
    const lineTotal = item.price * item.qty;
    html += `
      <div class="cart-item">
        <div class="cart-item__info">
          <div class="cart-item__name">${item.grade}</div>
          <div class="cart-item__code">${item.ebc_number}</div>
        </div>
        <div class="cart-item__controls">
          <button class="qty-btn" onclick="updateQty('${item.ebc_number}', -1)">−</button>
          <span class="qty-display">${item.qty}</span>
          <button class="qty-btn" onclick="updateQty('${item.ebc_number}', 1)">+</button>
          <button class="remove-btn" onclick="removeFromCart('${item.ebc_number}')" title="Remove">×</button>
        </div>
        <div class="cart-item__price">${fmt(lineTotal)}</div>
      </div>`;
  });

  container.innerHTML = html;

  const total = cart.reduce((sum, i) => sum + i.price * i.qty, 0);
  updateTotals(total);
  updateStickyCart(cart.length, total);
}

function updateTotals(totalInclVat) {
  const subtotalExcl = Math.round(totalInclVat / 1.15);
  const vat          = totalInclVat - subtotalExcl;
  setText('subtotal-excl', fmt(subtotalExcl));
  setText('vat-amount',    fmt(vat));
  setText('total-incl',    fmt(totalInclVat));
}

function updateStickyCart(count, total) {
  const el = document.getElementById('sticky-cart');
  if (count > 0) {
    setText('sticky-cart-count', count + (count === 1 ? ' item' : ' items'));
    setText('sticky-cart-total', fmt(total));
    el.classList.remove('hidden');
  } else {
    el.classList.add('hidden');
  }
}

function showOrderSections() {
  show('section-cart');
  show('section-details');
  show('section-payment');
  show('section-submit');
  const btn = document.getElementById('submit-btn');
  btn.disabled    = false;
  btn.textContent = 'PLACE ORDER →';
}

function hideOrderSections() {
  hide('section-cart');
  hide('section-details');
  hide('section-payment');
  hide('section-submit');
}

function scrollToCart() {
  document.getElementById('section-cart').scrollIntoView({ behavior: 'smooth' });
}

// ── Order submission ──────────────────────────────────────────
async function submitOrder() {
  const name  = document.getElementById('customer-name').value.trim();
  const phone = document.getElementById('customer-phone').value.trim();
  const email = document.getElementById('customer-email').value.trim();

  if (!name)  { alert('Please enter your name.');         document.getElementById('customer-name').focus();  return; }
  if (!phone) { alert('Please enter your phone number.'); document.getElementById('customer-phone').focus(); return; }
  if (cart.length === 0) { alert('Your cart is empty.'); return; }

  const btn = document.getElementById('submit-btn');
  btn.disabled    = true;
  btn.textContent = 'Placing order...';

  try {
    const payload = {
      action:         'submitOrder',
      customer_name:  name,
      customer_phone: phone,
      customer_email: email,
      vehicle:        currentVehicle,
      variant:        currentVariant,
      items:          cart.map(i => ({ ebc_number: i.ebc_number, qty: i.qty }))
    };

    const res = await fetch(API_URL, {
      method:  'POST',
      body:    JSON.stringify(payload)
    });
    const data = await res.json();

    if (data.success) {
      const customerDetails = { name, phone, email, vehicle: currentVehicle };
      const cartSnapshot = cart.map(i => ({ ...i }));
      showConfirmation(data, customerDetails, cartSnapshot);
    } else {
      alert('Order failed: ' + (data.error || 'Unknown error. Please try again.'));
      btn.disabled    = false;
      btn.textContent = 'Place Order';
    }

  } catch (e) {
    alert('Network error. Please check your connection and try again.');
    btn.disabled    = false;
    btn.textContent = 'Place Order';
  }
}

let lastOrder = null;

function showConfirmation(data, customerDetails, cartSnapshot) {
  // Hide order sections
  hide('section-parts');
  hide('section-cart');
  hide('section-details');
  hide('section-payment');
  hide('section-submit');
  hide('sticky-cart');

  // Store for invoice generation
  lastOrder = { data, customerDetails, cartSnapshot };

  // Show confirmation
  show('section-confirmation');
  setText('confirmation-order-number', 'Order ' + data.order_number);
  setText('confirmation-total',        fmt(data.total_incl_vat) + ' incl VAT');
  setText('confirmation-instruction',  data.message || 'Please EFT and send proof of payment via WhatsApp.');

  const waNumber = String(publicConfig.contact_whatsapp || '').replace(/\D/g, '');
  const waText   = encodeURIComponent('Hi, here is my proof of payment for order ' + data.order_number + '.');
  document.getElementById('confirmation-whatsapp').href = 'https://wa.me/' + waNumber + '?text=' + waText;

  document.getElementById('section-confirmation').scrollIntoView({ behavior: 'smooth', block: 'start' });

  // Reset cart
  cart = [];
  updateCartDisplay();
}

function downloadInvoice() {
  if (!lastOrder) return;
  const { data, customerDetails, cartSnapshot } = lastOrder;
  const today = new Date().toLocaleDateString('en-ZA', { year: 'numeric', month: 'long', day: 'numeric' });

  const SHIPPING_INCL_VAT = 300;
  const SHIPPING_EXCL_VAT = Math.round(SHIPPING_INCL_VAT / 1.15);

  const itemRows = cartSnapshot.map(item =>
    `<tr>
      <td>${item.ebc_number}${item.description ? ' — ' + item.description : ''}<br><small style="color:#666">${item.grade || ''}</small></td>
      <td style="text-align:center">${item.qty}</td>
      <td style="text-align:right">${fmt(item.price)}</td>
      <td style="text-align:right">${fmt(item.price * item.qty)}</td>
    </tr>`
  ).join('');

  const shippingRow = `<tr>
    <td>Courier / Delivery<br><small style="color:#666">Flat rate incl VAT</small></td>
    <td style="text-align:center">1</td>
    <td style="text-align:right">${fmt(SHIPPING_INCL_VAT)}</td>
    <td style="text-align:right">${fmt(SHIPPING_INCL_VAT)}</td>
  </tr>`;

  const subtotalExcl = Math.round(data.total_incl_vat - data.vat_amount);
  const grandTotalInclVat = data.total_incl_vat + SHIPPING_INCL_VAT;
  const grandVat = data.vat_amount + (SHIPPING_INCL_VAT - SHIPPING_EXCL_VAT);
  const grandSubtotalExcl = subtotalExcl + SHIPPING_EXCL_VAT;

  const html = `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<title>Invoice ${data.order_number}</title>
<style>
  body { font-family: Arial, sans-serif; font-size: 13px; color: #222; margin: 0; padding: 32px; }
  .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 32px; }
  .header__logos { display: flex; align-items: center; gap: 14px; }
  .logo { height: 56px; width: auto; object-fit: contain; }
  .logo-divider { width: 1px; height: 48px; background: #ccc; }
  .brand-name { font-size: 1rem; font-weight: 700; color: #1a3a6b; line-height: 1.2; }
  .brand-division { font-size: 0.75rem; color: #888; font-style: italic; }
  .invoice-title { text-align: right; }
  .invoice-title h1 { font-size: 2.2rem; font-weight: 900; letter-spacing: 2px; margin: 0; color: #1a3a6b; }
  .invoice-title p { margin: 2px 0; color: #555; }
  .meta { display: flex; justify-content: space-between; margin-bottom: 32px; }
  .bill-to h3 { margin: 0 0 6px; font-size: 0.8rem; color: #888; text-transform: uppercase; }
  .bill-to p { margin: 2px 0; font-weight: 600; }
  .summary-box { border: 2px solid #1a3a6b; padding: 10px 16px; text-align: right; }
  .summary-box .label { color: #888; font-size: 0.85rem; }
  .summary-box .amount { font-size: 1.3rem; font-weight: 700; color: #1a3a6b; }
  table { width: 100%; border-collapse: collapse; margin-bottom: 24px; }
  thead tr { background: #1a3a6b; color: #fff; }
  thead th { padding: 10px 12px; text-align: left; font-size: 0.85rem; }
  tbody tr:nth-child(even) { background: #f7f7f7; }
  tbody td { padding: 10px 12px; vertical-align: top; }
  .totals { width: 260px; margin-left: auto; }
  .totals td { padding: 4px 8px; }
  .totals .total-row td { font-weight: 700; font-size: 1rem; border-top: 2px solid #1a3a6b; padding-top: 8px; }
  .footer { margin-top: 40px; font-size: 0.8rem; color: #888; border-top: 1px solid #ddd; padding-top: 12px; }
  @media print { body { padding: 0; } button { display: none; } }
</style>
</head>
<body>
<div class="header">
  <div class="header__logos">
    <img class="logo" src="css/logo-sb.jpg" alt="Sabali's Motor Spares">
    <div class="logo-divider"></div>
    <img class="logo" src="css/logo.jpg" alt="Stop Shop Automotive">
    <div>
      <div class="brand-name">Stop Shop Automotive</div>
      <div class="brand-division">A division of Sabali's Motor Spares</div>
    </div>
  </div>
  <div class="invoice-title">
    <h1>INVOICE</h1>
    <p># ${data.order_number}</p>
  </div>
</div>

<div class="meta">
  <div class="bill-to">
    <h3>Bill To</h3>
    <p>${customerDetails.name}</p>
    ${customerDetails.email ? '<p>' + customerDetails.email + '</p>' : ''}
    <p>${customerDetails.phone}</p>
    <p style="margin-top:8px;color:#555">${customerDetails.vehicle}</p>
  </div>
  <div>
    <table style="width:auto;margin:0">
      <tr><td style="color:#888;padding:3px 8px">Date</td><td style="padding:3px 8px;font-weight:600">${today}</td></tr>
      <tr><td style="color:#888;padding:3px 8px">Due Date</td><td style="padding:3px 8px;font-weight:600">${today}</td></tr>
    </table>
    <div class="summary-box" style="margin-top:8px">
      <div class="label">Balance Due</div>
      <div class="amount">ZAR ${grandTotalInclVat.toLocaleString('en-ZA', {minimumFractionDigits:2})}</div>
    </div>
  </div>
</div>

<table>
  <thead>
    <tr>
      <th>Item</th>
      <th style="text-align:center">Qty</th>
      <th style="text-align:right">Rate</th>
      <th style="text-align:right">Amount</th>
    </tr>
  </thead>
  <tbody>${itemRows}${shippingRow}</tbody>
</table>

<table class="totals">
  <tr><td>Subtotal (excl VAT)</td><td style="text-align:right">${fmt(grandSubtotalExcl)}</td></tr>
  <tr><td>VAT (15%)</td><td style="text-align:right">${fmt(grandVat)}</td></tr>
  <tr class="total-row"><td>Total</td><td style="text-align:right">ZAR ${grandTotalInclVat.toLocaleString('en-ZA', {minimumFractionDigits:2})}</td></tr>
</table>

<div class="footer">
  <strong>Stop Shop Automotive</strong> &nbsp;|&nbsp; ${publicConfig.collection_address || ''} &nbsp;|&nbsp; WhatsApp: ${publicConfig.contact_whatsapp || ''}
  <br>Bank: ${publicConfig.bank_name || ''} &nbsp;|&nbsp; Account: ${publicConfig.account_number || ''} &nbsp;|&nbsp; Branch: ${publicConfig.branch_code || ''} &nbsp;|&nbsp; Ref: ${customerDetails.name} StopShop
</div>
</body>
</html>`;

  const win = window.open('', '_blank');
  win.document.write(html);
  win.document.close();
  win.focus();
  setTimeout(() => win.print(), 500);
}

function startNewOrder() {
  hide('section-confirmation');
  hide('section-parts');
  show('section-vehicle');
  cart            = [];
  currentVehicle  = '';
  currentVariant  = '';
  updateCartDisplay();

  // Reset vehicle dropdowns
  const makeSelect    = document.getElementById('make-select');
  const modelSelect   = document.getElementById('model-select');
  const variantSelect = document.getElementById('variant-select');
  const yearSelect    = document.getElementById('year-select');
  makeSelect.value    = '';
  modelSelect.innerHTML  = '<option value="">— select make first —</option>';
  variantSelect.innerHTML = '<option value="">— select model first —</option>';
  yearSelect.innerHTML    = '<option value="">— select variant first —</option>';
  modelSelect.disabled   = true;
  variantSelect.disabled = true;
  yearSelect.disabled    = true;
  document.getElementById('find-parts-btn').disabled = true;

  // Reset customer fields
  document.getElementById('customer-name').value  = '';
  document.getElementById('customer-phone').value = '';
  document.getElementById('customer-email').value = '';

  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ── Event bindings ────────────────────────────────────────────
function bindEvents() {
  document.getElementById('make-select').addEventListener('change', onMakeChange);
  document.getElementById('model-select').addEventListener('change', onModelChange);
  document.getElementById('variant-select').addEventListener('change', onVariantChange);
  document.getElementById('year-select').addEventListener('change', onYearChange);
  document.getElementById('find-parts-btn').addEventListener('click', findParts);
  document.getElementById('submit-btn').addEventListener('click', submitOrder);
  document.getElementById('new-order-btn').addEventListener('click', startNewOrder);
  document.getElementById('home-btn').addEventListener('click', startNewOrder);
  document.getElementById('download-invoice-btn').addEventListener('click', downloadInvoice);
}
