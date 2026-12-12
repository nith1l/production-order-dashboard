// Adds a few sample orders:  npm run seed
const { openDb } = require('./db');

const db = openDb();
const insert = db.prepare(
  'INSERT INTO orders (product_name, quantity, status, due_date) VALUES (?, ?, ?, ?)'
);

insert.run('Steel Bracket A12', 500, 'Pending', '2026-12-20');
insert.run('Aluminium Panel X', 120, 'In Progress', '2026-12-15');
insert.run('Copper Wiring Set', 80, 'Completed', '2026-12-05');

console.log('Added 3 sample orders.');
