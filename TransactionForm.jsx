import { useState } from 'react'

export default function TransactionForm({ categories, shops, activeShop, onAdd, onDone }) {
  const today = new Date().toISOString().split('T')[0]
  const [form, setForm] = useState({
    amount: '', type: 'expense', date: today, note: '',
    category_id: '', shop_id: activeShop || ''
  })
  const [saved, setSaved] = useState(false)

  const filtered = categories.filter(c => c.type === form.type)

  const handle = (e) => {
    const { name, value } = e.target
    setForm(f => ({ ...f, [name]: value, ...(name === 'type' ? { category_id: '' } : {}) }))
  }

  const submit = async () => {
    if (!form.amount || !form.date || !form.shop_id) return
    await onAdd({ ...form, amount: parseFloat(form.amount), shop_id: parseInt(form.shop_id), category_id: form.category_id || null })
    setSaved(true)
    setTimeout(() => {
      setSaved(false)
      setForm(f => ({ ...f, amount: '', note: '', category_id: '' }))
    }, 1200)
  }

  return (
    <div className="form-wrap">
      <h2>Yangi tranzaksiya</h2>
      <div className="form">
        <div className="type-toggle">
          <button type="button" className={form.type === 'income' ? 'active income' : ''}
            onClick={() => setForm(f => ({ ...f, type: 'income', category_id: '' }))}>📈 Kirim</button>
          <button type="button" className={form.type === 'expense' ? 'active expense' : ''}
            onClick={() => setForm(f => ({ ...f, type: 'expense', category_id: '' }))}>📉 Chiqim</button>
        </div>

        <label>Do'kon
          <select name="shop_id" value={form.shop_id} onChange={handle}>
            <option value="">— Tanlang —</option>
            {shops.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </label>

        <label>Summa (so'm)
          <input name="amount" type="number" placeholder="0" value={form.amount} onChange={handle} min="0" />
        </label>

        <label>Kategoriya
          <select name="category_id" value={form.category_id} onChange={handle}>
            <option value="">— Tanlang —</option>
            {filtered.map(c => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}
          </select>
        </label>

        <label>Sana
          <input name="date" type="date" value={form.date} onChange={handle} />
        </label>

        <label>Izoh (ixtiyoriy)
          <input name="note" type="text" placeholder="Izoh..." value={form.note} onChange={handle} />
        </label>

        <button className={`submit-btn ${form.type}`} onClick={submit}>
          {saved ? '✓ Saqlandi!' : 'Saqlash'}
        </button>
      </div>
    </div>
  )
}
