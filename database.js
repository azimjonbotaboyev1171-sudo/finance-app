const Database = require('better-sqlite3');
const path = require('path');

const db = new Database(path.join(__dirname, 'finance.db'));

db.exec(`
  CREATE TABLE IF NOT EXISTS shops (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    color TEXT DEFAULT '#1D9E75'
  );

  CREATE TABLE IF NOT EXISTS categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    type TEXT NOT NULL CHECK(type IN ('income','expense')),
    color TEXT DEFAULT '#888888',
    icon TEXT DEFAULT '📦'
  );

  CREATE TABLE IF NOT EXISTS transactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    amount REAL NOT NULL,
    type TEXT NOT NULL CHECK(type IN ('income','expense')),
    date TEXT NOT NULL,
    note TEXT,
    category_id INTEGER,
    shop_id INTEGER,
    created_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (category_id) REFERENCES categories(id),
    FOREIGN KEY (shop_id) REFERENCES shops(id)
  );

  CREATE TABLE IF NOT EXISTS loans (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    shop_id INTEGER NOT NULL,
    amount REAL NOT NULL,
    date TEXT NOT NULL,
    note TEXT,
    status TEXT DEFAULT 'active',
    created_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (shop_id) REFERENCES shops(id)
  );

  CREATE TABLE IF NOT EXISTS loan_payments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    loan_id INTEGER NOT NULL,
    amount REAL NOT NULL,
    date TEXT NOT NULL,
    note TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (loan_id) REFERENCES loans(id)
  );
`);

// Default do'konlar
const shopCount = db.prepare('SELECT COUNT(*) as c FROM shops').get();
if (shopCount.c === 0) {
  db.prepare("INSERT INTO shops (name, color) VALUES (?, ?)").run("YATT BOTABOYEV", '#1D9E75');
  db.prepare("INSERT INTO shops (name, color) VALUES (?, ?)").run("AISHA SMILE", '#9B59B6');
}

// Default kategoriyalar
const catCount = db.prepare('SELECT COUNT(*) as c FROM categories').get();
if (catCount.c === 0) {
  const ins = db.prepare('INSERT INTO categories (name, type, color, icon) VALUES (?,?,?,?)');
  ins.run('Savdo', 'income', '#1D9E75', '💰');
  ins.run('Xizmat', 'income', '#378ADD', '🛠️');
  ins.run('Boshqa kirim', 'income', '#639922', '📈');
  ins.run('Mol sotib olish', 'expense', '#D85A30', '🛒');
  ins.run('Arenda', 'expense', '#993556', '🏠');
  ins.run('Transport', 'expense', '#BA7517', '🚗');
  ins.run('Maosh', 'expense', '#534AB7', '👥');
  ins.run('Kommunal', 'expense', '#888780', '💡');
  ins.run('Reklama', 'expense', '#E91E8C', '📣');
  ins.run('Boshqa chiqim', 'expense', '#A32D2D', '📦');
}

module.exports = db;
