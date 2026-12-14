const productName = document.getElementById('productName');
const productDescription = document.getElementById('productDescription');
const productPrice = document.getElementById('productPrice');
const productCurrency = document.getElementById('productCurrency');
const stockEl = document.getElementById('stock');
const totalEl = document.getElementById('total');
const form = document.getElementById('orderForm');
const msg = document.getElementById('msg');

let currentProduct = null;

function formatMoney(value, currency) {
  return '$' + Number(value).toFixed(2) + (currency ? '' : '');
}

function updateTotal() {
  if (!currentProduct) return;
  const qty = Math.max(1, Number(form.quantity.value) || 1);
  totalEl.textContent = formatMoney(currentProduct.price * qty, currentProduct.currency);
}

async function loadProduct() {
  const res = await fetch('/api/product');
  currentProduct = await res.json();
  productName.textContent = currentProduct.name;
  productDescription.textContent = currentProduct.description;
  productPrice.textContent = '$' + Number(currentProduct.price).toFixed(2);
  productCurrency.textContent = currentProduct.currency;
  stockEl.textContent = currentProduct.stock;
  updateTotal();
}

form.quantity.addEventListener('input', updateTotal);

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  msg.className = 'msg';
  msg.style.display = 'none';

  const payload = {
    name: form.name.value.trim(),
    phone: form.phone.value.trim(),
    address: form.address.value.trim(),
    quantity: Number(form.quantity.value)
  };

  try {
    const res = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const result = await res.json();
    msg.textContent = result.message || (res.ok ? 'Order placed.' : 'Error');
    msg.className = 'msg ' + (res.ok ? 'ok' : 'err');
    msg.style.display = 'block';

    if (res.ok) {
      stockEl.textContent = result.remainingStock;
      form.reset();
      form.quantity.value = 1;
      updateTotal();
    }
  } catch (err) {
    msg.textContent = 'Network error. Please try again.';
    msg.className = 'msg err';
    msg.style.display = 'block';
  }
});

loadProduct().catch(() => {
  msg.textContent = 'Could not load product.';
  msg.className = 'msg err';
  msg.style.display = 'block';
});
