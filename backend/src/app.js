const express = require('express');

const STATUSES = ['Pending', 'In Progress', 'Completed'];

// The database uses snake_case, the frontend uses camelCase. This converts one row.
function formatOrder(row) {
  return {
    id: row.id,
    orderId: 'ORD-' + String(row.id).padStart(4, '0'), // e.g. ORD-0007
    productName: row.product_name,
    quantity: row.quantity,
    status: row.status,
    dueDate: row.due_date,
  };
}

// Catches dates that look fine but don't exist, like 2026-02-31.
function isRealDate(text) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const date = new Date(text);
  return !isNaN(date) && date.toISOString().slice(0, 10) === text;
}

function createApp(db) {
  const app = express();
  app.use(express.json());

  // GET /api/orders -> every order, newest first
  app.get('/api/orders', (req, res) => {
    const rows = db.prepare('SELECT * FROM orders ORDER BY id DESC').all();
    res.json(rows.map(formatOrder));
  });

  // POST /api/orders -> create a new order
  app.post('/api/orders', (req, res) => {
    const { productName, quantity, dueDate } = req.body;

    const errors = [];
    if (typeof productName !== 'string' || !productName.trim()) {
      errors.push('Product name is required.');
    }
    if (!Number.isInteger(quantity) || quantity <= 0) {
      errors.push('Quantity must be a whole number above 0.');
    }
    if (!isRealDate(dueDate)) {
      errors.push('Due date must be a real date (YYYY-MM-DD).');
    }
    if (errors.length > 0) {
      return res.status(400).json({ message: 'Please fix the form.', errors });
    }

    const result = db
      .prepare('INSERT INTO orders (product_name, quantity, due_date) VALUES (?, ?, ?)')
      .run(productName.trim(), quantity, dueDate);

    const row = db.prepare('SELECT * FROM orders WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json(formatOrder(row));
  });

  // PATCH /api/orders/:id -> change an order's status
  app.patch('/api/orders/:id', (req, res) => {
    const id = Number(req.params.id);
    const { status } = req.body;

    if (!STATUSES.includes(status)) {
      return res.status(400).json({ message: 'Status must be Pending, In Progress or Completed.' });
    }

    const row = db.prepare('SELECT * FROM orders WHERE id = ?').get(id);
    if (!row) {
      return res.status(404).json({ message: 'Order not found.' });
    }

    db.prepare('UPDATE orders SET status = ? WHERE id = ?').run(status, id);
    const updated = db.prepare('SELECT * FROM orders WHERE id = ?').get(id);
    res.json(formatOrder(updated));
  });

  // Unknown URL
  app.use((req, res) => res.status(404).json({ message: 'Route not found.' }));

  // Anything unexpected (like broken JSON) ends up here
  app.use((err, req, res, next) => {
    if (err.type === 'entity.parse.failed') {
      return res.status(400).json({ message: 'That is not valid JSON.' });
    }
    console.error(err);
    res.status(500).json({ message: 'Something went wrong on the server.' });
  });

  return app;
}

module.exports = { createApp };
