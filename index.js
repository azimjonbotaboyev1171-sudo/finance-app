const express = require('express');
const cors = require('cors');
const ExcelJS = require('exceljs');
const db = require('./database');

const app = express();
const PORT = 3001;

const ADMIN_PASSWORD = 'admin123';
const SECRET_TOKEN = 'finance-secret-key-2024';

app.use(cors());
app.use(express.json());

function auth(req, res, next) {
  if (req.headers['authorization'] !== `Bearer ${SECRET_TOKEN}`)
    return res.status(401).json({ error: "Ruxsat yo'q" });
  next();
}

// LOGIN
app.post('/api/login', (req, res) => {
  if (req.body.password === ADMIN_PASSWORD) res.json({ token: SECRET_TOKEN });
  else res.status(401).json({ error: "Parol noto'g'ri" });
});

// DO'KONLAR
app.get('/api/shops', auth, (req, res) => res.json(db.prepare('SELECT * FROM shops').all()));

// KATEGORIYALAR
app.get('/api/categories', auth, (req, res) => res.json(db.prepare('SELECT * FROM categories ORDER BY type, name').all()));

// TRANZAKSIYALAR
app.get('/api/transactions', auth, (req, res) => {
  const { shop_id, month } = req.query;
  let q = `SELECT t.*, c.name as category_name, c.color as category_color, c.icon as category_icon, s.name as shop_name
           FROM transactions t
           LEFT JOIN categories c ON t.category_id = c.id
           LEFT JOIN shops s ON t.shop_id = s.id WHERE 1=1`;
  const p = [];
  if (shop_id) { q += ' AND t.shop_id=?'; p.push(shop_id); }
  if (month)   { q += " AND strftime('%Y-%m', t.date)=?"; p.push(month); }
  q += ' ORDER BY t.date DESC, t.id DESC';
  res.json(db.prepare(q).all(...p));
});

app.post('/api/transactions', auth, (req, res) => {
  const { amount, type, date, note, category_id, shop_id } = req.body;
  const r = db.prepare('INSERT INTO transactions (amount,type,date,note,category_id,shop_id) VALUES (?,?,?,?,?,?)')
    .run(amount, type, date, note, category_id, shop_id);
  res.json({ id: r.lastInsertRowid, ...req.body });
});

app.delete('/api/transactions/:id', auth, (req, res) => {
  db.prepare('DELETE FROM transactions WHERE id=?').run(req.params.id);
  res.json({ success: true });
});

// STATISTIKA
app.get('/api/stats', auth, (req, res) => {
  const { shop_id, month } = req.query;
  const p = [];
  let w = 'WHERE 1=1';
  if (shop_id) { w += ' AND shop_id=?'; p.push(shop_id); }
  if (month)   { w += " AND strftime('%Y-%m', date)=?"; p.push(month); }

  const income  = db.prepare(`SELECT COALESCE(SUM(amount),0) as t FROM transactions ${w} AND type='income'`).get(...p);
  const expense = db.prepare(`SELECT COALESCE(SUM(amount),0) as t FROM transactions ${w} AND type='expense'`).get(...p);

  const byCategory = db.prepare(`
    SELECT c.name, c.icon, c.type, c.color, COALESCE(SUM(t.amount),0) as total
    FROM transactions t
    LEFT JOIN categories c ON t.category_id = c.id
    ${w}
    GROUP BY t.category_id ORDER BY total DESC
  `).all(...p);

  const mp = shop_id ? [shop_id] : [];
  const mw = shop_id ? 'WHERE shop_id=?' : '';
  const monthly = db.prepare(`
    SELECT strftime('%Y-%m', date) as month,
      SUM(CASE WHEN type='income' THEN amount ELSE 0 END) as income,
      SUM(CASE WHEN type='expense' THEN amount ELSE 0 END) as expense
    FROM transactions ${mw}
    GROUP BY month ORDER BY month DESC LIMIT 6
  `).all(...mp);

  res.json({ total_income: income.t, total_expense: expense.t, balance: income.t - expense.t, byCategory, monthly });
});

// QARZLAR
app.get('/api/loans', auth, (req, res) => {
  const { shop_id } = req.query;
  let q = `SELECT l.*, s.name as shop_name,
    COALESCE((SELECT SUM(amount) FROM loan_payments WHERE loan_id=l.id), 0) as paid
    FROM loans l LEFT JOIN shops s ON l.shop_id=s.id WHERE 1=1`;
  const p = [];
  if (shop_id) { q += ' AND l.shop_id=?'; p.push(shop_id); }
  q += ' ORDER BY l.date DESC';
  const rows = db.prepare(q).all(...p);
  res.json(rows.map(r => ({ ...r, remaining: r.amount - r.paid })));
});

app.post('/api/loans', auth, (req, res) => {
  const { shop_id, amount, date, note } = req.body;
  const r = db.prepare('INSERT INTO loans (shop_id,amount,date,note) VALUES (?,?,?,?)').run(shop_id, amount, date, note);
  res.json({ id: r.lastInsertRowid, ...req.body });
});

app.post('/api/loans/:id/pay', auth, (req, res) => {
  const { amount, date, note } = req.body;
  db.prepare('INSERT INTO loan_payments (loan_id,amount,date,note) VALUES (?,?,?,?)').run(req.params.id, amount, date, note);
  const loan = db.prepare('SELECT amount FROM loans WHERE id=?').get(req.params.id);
  const paid = db.prepare('SELECT COALESCE(SUM(amount),0) as t FROM loan_payments WHERE loan_id=?').get(req.params.id);
  if (paid.t >= loan.amount) db.prepare("UPDATE loans SET status='closed' WHERE id=?").run(req.params.id);
  res.json({ success: true });
});

app.delete('/api/loans/:id', auth, (req, res) => {
  db.prepare('DELETE FROM loan_payments WHERE loan_id=?').run(req.params.id);
  db.prepare('DELETE FROM loans WHERE id=?').run(req.params.id);
  res.json({ success: true });
});

// EXCEL EKSPORT
app.get('/api/export', auth, async (req, res) => {
  const { shop_id, month } = req.query;
  const shops = shop_id
    ? db.prepare('SELECT * FROM shops WHERE id=?').all(shop_id)
    : db.prepare('SELECT * FROM shops').all();

  const wb = new ExcelJS.Workbook();
  wb.creator = 'Finance Admin';

  for (const shop of shops) {
    const ws = wb.addWorksheet(shop.name);

    ws.mergeCells('A1:G1');
    const tc = ws.getCell('A1');
    tc.value = `${shop.name}${month ? ` — ${month}` : ' — Barcha vaqt'}`;
    tc.font = { bold: true, size: 14, color: { argb: 'FF1D9E75' } };
    tc.alignment = { horizontal: 'center' };
    ws.addRow([]);

    const hr = ws.addRow(['№', 'Sana', 'Tur', 'Kategoriya', "Summa (so'm)", 'Izoh', "Do'kon"]);
    hr.eachCell(c => {
      c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1D9E75' } };
      c.font = { bold: true, color: { argb: 'FFFFFFFF' } };
      c.alignment = { horizontal: 'center' };
    });

    let q = `SELECT t.*, c.name as category_name, s.name as shop_name
             FROM transactions t LEFT JOIN categories c ON t.category_id=c.id LEFT JOIN shops s ON t.shop_id=s.id
             WHERE t.shop_id=?`;
    const p = [shop.id];
    if (month) { q += " AND strftime('%Y-%m', t.date)=?"; p.push(month); }
    q += ' ORDER BY t.date DESC';
    const rows = db.prepare(q).all(...p);

    let totalIn = 0, totalEx = 0;
    rows.forEach((t, i) => {
      const isIn = t.type === 'income';
      if (isIn) totalIn += t.amount; else totalEx += t.amount;
      const r = ws.addRow([i+1, t.date, isIn?'Kirim':'Chiqim', t.category_name||'—', isIn?t.amount:-t.amount, t.note||'—', t.shop_name]);
      r.getCell(5).numFmt = '#,##0';
      r.getCell(5).font = { bold: true, color: { argb: isIn ? 'FF0F6E56' : 'FF993C1D' } };
      r.getCell(3).font = { color: { argb: isIn ? 'FF0F6E56' : 'FF993C1D' } };
      if (i%2===1) r.eachCell(c => { c.fill = { type:'pattern', pattern:'solid', fgColor:{argb:'FFF9F9F7'} }; });
    });

    ws.addRow([]);
    const addSum = (label, val, color) => {
      const r = ws.addRow(['','','',label,val,'','']);
      r.getCell(4).font = { bold: true };
      r.getCell(5).numFmt = '#,##0';
      r.getCell(5).font = { bold: true, color: { argb: color } };
    };
    addSum('Jami kirim:', totalIn, 'FF0F6E56');
    addSum('Jami chiqim:', totalEx, 'FF993C1D');
    addSum('Balans:', totalIn-totalEx, totalIn>=totalEx?'FF185FA5':'FFA32D2D');

    // Qarzlar sheet ga
    ws.addRow([]);
    ws.addRow(['','','','--- QARZLAR ---','','','']);
    const lhdr = ws.addRow(['Sana','Berilgan',"To'langan",'Qoldiq','Izoh','','']);
    lhdr.eachCell(c => { c.font = { bold: true }; });
    const loans = db.prepare(`SELECT l.*, COALESCE((SELECT SUM(amount) FROM loan_payments WHERE loan_id=l.id),0) as paid FROM loans l WHERE shop_id=?`).all(shop.id);
    loans.forEach(l => {
      const rem = l.amount - l.paid;
      const lr = ws.addRow([l.date, l.amount, l.paid, rem, l.note||'—','','']);
      [2,3,4].forEach(i => { lr.getCell(i).numFmt='#,##0'; });
      lr.getCell(4).font = { color: { argb: rem>0?'FFA32D2D':'FF0F6E56' }, bold: true };
    });

    ws.columns = [{width:5},{width:12},{width:10},{width:18},{width:16},{width:22},{width:14}];
  }

  // Umumiy sheet
  if (!shop_id) {
    const sum = wb.addWorksheet('UMUMIY');
    sum.mergeCells('A1:E1');
    const t = sum.getCell('A1');
    t.value = "Barcha do'konlar — Umumiy hisobot";
    t.font = { bold:true, size:14, color:{argb:'FF1D9E75'} };
    t.alignment = { horizontal:'center' };
    sum.addRow([]);
    const h = sum.addRow(["Do'kon","Jami kirim","Jami chiqim","Balans","Qarz qoldig'i"]);
    h.eachCell(c => { c.font={bold:true,color:{argb:'FFFFFFFF'}}; c.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FF1D9E75'}}; });
    for (const shop of shops) {
      const inc  = db.prepare("SELECT COALESCE(SUM(amount),0) as t FROM transactions WHERE type='income' AND shop_id=?").get(shop.id);
      const exp  = db.prepare("SELECT COALESCE(SUM(amount),0) as t FROM transactions WHERE type='expense' AND shop_id=?").get(shop.id);
      const loan = db.prepare("SELECT COALESCE(SUM(l.amount - COALESCE(p.paid,0)),0) as t FROM loans l LEFT JOIN (SELECT loan_id, SUM(amount) as paid FROM loan_payments GROUP BY loan_id) p ON l.id=p.loan_id WHERE l.shop_id=?").get(shop.id);
      const r = sum.addRow([shop.name, inc.t, exp.t, inc.t-exp.t, loan.t]);
      [2,3,4,5].forEach(i => { r.getCell(i).numFmt='#,##0'; });
      r.getCell(4).font = { bold:true, color:{argb:inc.t>=exp.t?'FF185FA5':'FFA32D2D'} };
      r.getCell(5).font = { bold:true, color:{argb:loan.t>0?'FFA32D2D':'FF0F6E56'} };
    }
    sum.columns = [{width:20},{width:16},{width:16},{width:14},{width:16}];
  }

  res.setHeader('Content-Type','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition',`attachment; filename="hisobot_${month||'barchasi'}.xlsx"`);
  await wb.xlsx.write(res);
  res.end();
});

app.listen(PORT, () => console.log(`Server: http://localhost:${PORT}`));
