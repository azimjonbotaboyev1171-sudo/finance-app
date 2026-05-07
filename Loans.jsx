import { useState } from 'react'

export default function Loans({ loans, shops, activeShop, onAdd, onPay, onDelete }) {
  const today = new Date().toISOString().split('T')[0]
  const fmt = (n) => new Intl.NumberFormat('uz-UZ').format(Math.round(n))
  const [form, setForm] = useState({ shop_id: activeShop || '', amount: '', date: today, note: '' })
  const [payForm, setPayForm] = useState({})
  const [showPay, setShowPay] = useState(null)
  const [showAdd, setShowAdd] = useState(false)

  const handleAdd = async () => {
    if (!form.amount || !form.shop_id) return
    await onAdd({ ...form, amount: parseFloat(form.amount), shop_id: parseInt(form.shop_id) })
    setForm({ shop_id: activeShop || '', amount: '', date: today, note: '' })
    setShowAdd(false)
  }

  const handlePay = async (loanId) => {
    const p = payForm[loanId]
    if (!p?.amount) return
    await onPay(loanId, { amount: parseFloat(p.amount), date: p.date || today, note: p.note || '' })
    setShowPay(null); setPayForm({})
  }

  const totalRemaining = loans.filter(l => l.remaining > 0).reduce((s, l) => s + l.remaining, 0)
  const totalLoaned = loans.reduce((s, l) => s + l.amount, 0)
  const totalPaid = loans.reduce((s, l) => s + l.paid, 0)
  const displayShops = activeShop ? shops.filter(s => s.id === activeShop) : shops

  return (
    <div className="loans-wrap">
      <div className="loan-stats">
        <div className="loan-stat">
          <span className="stat-icon">💸</span>
          <span className="stat-label">Berilgan qarz</span>
          <span className="stat-value" style={{color:'#993C1D'}}>{fmt(totalLoaned)}</span>
          <span className="stat-unit">so'm</span>
        </div>
        <div className="loan-stat">
          <span className="stat-icon">✅</span>
          <span className="stat-label">Qaytib kelgan</span>
          <span className="stat-value" style={{color:'#0F6E56'}}>{fmt(totalPaid)}</span>
          <span className="stat-unit">so'm</span>
        </div>
        <div className="loan-stat balance">
          <span className="stat-icon">{totalRemaining > 0 ? '⏳' : '🎉'}</span>
          <span className="stat-label">Qoldiq qarz</span>
          <span className="stat-value" style={{color: totalRemaining > 0 ? '#A32D2D' : '#0F6E56'}}>{fmt(totalRemaining)}</span>
          <span className="stat-unit">so'm</span>
        </div>
      </div>

      <button className="add-loan-btn" onClick={() => setShowAdd(!showAdd)}>
        {showAdd ? '✕ Bekor' : '+ Yangi qarz kiritish'}
      </button>

      {showAdd && (
        <div className="loan-form">
          <h3>Yangi qarz</h3>
          <label>Do'kon
            <select value={form.shop_id} onChange={e => setForm(f => ({...f, shop_id: e.target.value}))}>
              <option value="">— Tanlang —</option>
              {shops.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </label>
          <label>Qarz summasi (so'm)
            <input type="number" placeholder="0" value={form.amount} onChange={e => setForm(f => ({...f, amount: e.target.value}))} min="0" />
          </label>
          <label>Sana
            <input type="date" value={form.date} onChange={e => setForm(f => ({...f, date: e.target.value}))} />
          </label>
          <label>Izoh
            <input type="text" placeholder="Masalan: may oyi uchun qo'shildi" value={form.note} onChange={e => setForm(f => ({...f, note: e.target.value}))} />
          </label>
          <button className="submit-btn expense" onClick={handleAdd}>Saqlash</button>
        </div>
      )}

      {displayShops.map(shop => {
        const active = loans.filter(l => l.shop_id === shop.id && l.remaining > 0)
        const closed = loans.filter(l => l.shop_id === shop.id && l.remaining <= 0)
        const shopRem = active.reduce((s, l) => s + l.remaining, 0)

        return (
          <div key={shop.id} className="shop-loans">
            <div className="shop-loan-header">
              <span className="shop-loan-name">{shop.name}</span>
              {shopRem > 0
                ? <span className="loan-remaining-badge">⏳ {fmt(shopRem)} so'm qoldiq</span>
                : <span className="loan-clear-badge">✅ Qarz yo'q</span>
              }
            </div>

            {active.length === 0 && closed.length === 0 && (
              <p className="empty-loans">Qarz kiritilmagan</p>
            )}

            {active.map(loan => (
              <div key={loan.id} className="loan-card active">
                <div className="loan-top">
                  <div>
                    <span className="loan-date">📅 {loan.date}</span>
                    {loan.note && <span className="loan-note">{loan.note}</span>}
                  </div>
                  <button className="tx-del" onClick={() => onDelete(loan.id)}>×</button>
                </div>
                <div className="loan-amounts">
                  <div className="loan-amount-item">
                    <span>Berilgan</span>
                    <strong className="red">{fmt(loan.amount)}</strong>
                  </div>
                  <div className="loan-amount-item">
                    <span>Qaytgan</span>
                    <strong className="green">{fmt(loan.paid)}</strong>
                  </div>
                  <div className="loan-amount-item">
                    <span>Qoldi</span>
                    <strong className="red">{fmt(loan.remaining)}</strong>
                  </div>
                </div>
                <div className="loan-progress-bar">
                  <div className="loan-progress-fill" style={{width:`${Math.min((loan.paid/loan.amount)*100,100)}%`}} />
                </div>
                <p className="loan-pct">{Math.round((loan.paid/loan.amount)*100)}% qaytdi</p>

                {showPay === loan.id ? (
                  <div className="pay-form">
                    <input type="number" placeholder="To'langan summa" min="0"
                      value={payForm[loan.id]?.amount || ''}
                      onChange={e => setPayForm(f => ({...f, [loan.id]: {...f[loan.id], amount: e.target.value}}))} />
                    <input type="date"
                      value={payForm[loan.id]?.date || today}
                      onChange={e => setPayForm(f => ({...f, [loan.id]: {...f[loan.id], date: e.target.value}}))} />
                    <div className="pay-btns">
                      <button className="pay-btn" onClick={() => handlePay(loan.id)}>✓ Saqlash</button>
                      <button className="cancel-btn" onClick={() => setShowPay(null)}>Bekor</button>
                    </div>
                  </div>
                ) : (
                  <button className="pay-loan-btn" onClick={() => setShowPay(loan.id)}>+ Qaytarish kiritish</button>
                )}
              </div>
            ))}

            {closed.length > 0 && (
              <details className="closed-loans">
                <summary>✅ Yopilgan qarzlar ({closed.length})</summary>
                {closed.map(loan => (
                  <div key={loan.id} className="loan-card closed">
                    <div className="loan-top">
                      <div>
                        <span className="loan-date">📅 {loan.date}</span>
                        {loan.note && <span className="loan-note">{loan.note}</span>}
                      </div>
                      <button className="tx-del" onClick={() => onDelete(loan.id)}>×</button>
                    </div>
                    <span className="loan-done">✅ {fmt(loan.amount)} so'm — to'liq qaytdi</span>
                  </div>
                ))}
              </details>
            )}
          </div>
        )
      })}
    </div>
  )
}
