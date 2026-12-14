const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const DB_FILE = path.join(__dirname, 'orders.json');

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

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
