const Database = require('better-sqlite3');

// Opens the database file and creates the orders table if it's missing.
// Tests pass ':memory:' so they get a fresh, empty database every time.
function openDb(file = 'orders.db') {
  const db = new Database(file);
  db.exec(`
    CREATE TABLE IF NOT EXISTS orders (
      id           INTEGER PRIMARY KEY AUTOINCREMENT,
      product_name TEXT NOT NULL,
      quantity     INTEGER NOT NULL,
      status       TEXT NOT NULL DEFAULT 'Pending',
      due_date     TEXT NOT NULL
    )
  `);
  return db;
}

module.exports = { openDb };
