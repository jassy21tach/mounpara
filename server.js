const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const DB_FILE = path.join(__dirname, 'orders.json');

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const product = {
  id: 'mounpara-001',
  name: 'Mounpara',
  price: 29.99,
  currency: 'USD',
  description: 'Premium Mounpara product.',
  stock: 100
};

function readOrders() {
  if (!fs.existsSync(DB_FILE)) return [];
  try {
    return JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
  } catch {
    return [];
  }
}

function saveOrders(orders) {
  fs.writeFileSync(DB_FILE, JSON.stringify(orders, null, 2));
}

app.get('/', (req, res) => {
  res.send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${product.name}</title>
  <style>
    body { font-family: Arial, sans-serif; background: #f6f7fb; margin: 0; color: #222; }
    .wrap { max-width: 760px; margin: 40px auto; padding: 20px; }
    .card { background: #fff; border-radius: 12px; padding: 28px; box-shadow: 0 8px 24px rgba(0,0,0,.08); }
    h1 { margin-top: 0; color: #1f4b2c; }
    .price { font-size: 28px; font-weight: bold; margin: 12px 0; }
    label { display: block; margin: 12px 0 6px; font-weight: 600; }
    input { width: 100%; padding: 10px; border: 1px solid #ccc; border-radius: 8px; box-sizing: border-box; }
    button { margin-top: 18px; background: #1f7a43; color: #fff; border: none; padding: 12px 18px; border-radius: 8px; cursor: pointer; font-size: 16px; }
    button:hover { background: #186337; }
    .msg { margin-top: 16px; padding: 10px; border-radius: 8px; display: none; }
    .ok { background: #e8f7ee; color: #165c32; }
    .err { background: #fdecec; color: #8a1f1f; }
    .meta { color: #666; margin-bottom: 20px; }
  </style>
</head>
<body>
  <div class="wrap">
    <div class="card">
      <h1>${product.name}</h1>
      <p class="meta">${product.description}</p>
      <div class="price">$${product.price.toFixed(2)} ${product.currency}</div>
      <p>Stock: <span id="stock">${product.stock}</span></p>
      <form id="orderForm">
        <label for="name">Full Name</label>
        <input id="name" name="name" required />
        <label for="phone">Phone</label>
        <input id="phone" name="phone" required />
        <label for="address">Address</label>
        <input id="address" name="address" required />
        <label for="quantity">Quantity</label>
        <input id="quantity" name="quantity" type="number" min="1" value="1" required />
        <button type="submit">Order Now</button>
      </form>
      <div id="msg" class="msg"></div>
    </div>
  </div>
  <script>
    const form = document.getElementById('orderForm');
    const msg = document.getElementById('msg');
    const stockEl = document.getElementById('stock');
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      msg.style.display = 'none';
      const data = {
        name: form.name.value.trim(),
        phone: form.phone.value.trim(),
        address: form.address.value.trim(),
        quantity: Number(form.quantity.value)
      };
      try {
        const res = await fetch('/api/orders', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data)
        });
        const result = await res.json();
        msg.textContent = result.message || (res.ok ? 'Order placed.' : 'Error');
        msg.className = 'msg ' + (res.ok ? 'ok' : 'err');
        msg.style.display = 'block';
        if (res.ok) {
          stockEl.textContent = result.remainingStock;
          form.reset();
          form.quantity.value = 1;
        }
      } catch (err) {
        msg.textContent = 'Network error. Please try again.';
        msg.className = 'msg err';
        msg.style.display = 'block';
      }
    });
  </script>
</body>
</html>`);
});

app.get('/api/product', (req, res) => {
  res.json(product);
});

app.get('/api/orders', (req, res) => {
  res.json(readOrders());
});

app.post('/api/orders', (req, res) => {
  const { name, phone, address, quantity } = req.body;

  if (!name || !phone || !address) {
    return res.status(400).json({ message: 'Name, phone, and address are required.' });
  }

  const qty = Number(quantity);
  if (!Number.isInteger(qty) || qty < 1) {
    return res.status(400).json({ message: 'Quantity must be a positive integer.' });
  }

  if (qty > product.stock) {
    return res.status(400).json({ message: 'Not enough stock available.' });
  }

  const order = {
    id: 'ORD-' + Date.now(),
    productId: product.id,
    productName: product.name,
    customer: { name: String(name).trim(), phone: String(phone).trim(), address: String(address).trim() },
    quantity: qty,
    unitPrice: product.price,
    total: Number((product.price * qty).toFixed(2)),
    currency: product.currency,
    status: 'pending',
    createdAt: new Date().toISOString()
  };

  const orders = readOrders();
  orders.push(order);
  saveOrders(orders);
  product.stock -= qty;

  res.status(201).json({
    message: 'Order placed successfully.',
    order,
    remainingStock: product.stock
  });
});

app.listen(PORT, () => {
  console.log(`Mounpara server running on http://localhost:${PORT}`);
});
