import { useState } from 'react'

export default function Dashboard({ stats, onExport, month }) {
  const [exporting, setExporting] = useState(false)
  const [exportMonth, setExportMonth] = useState(month || '')
  if (!stats) return <p className="loading">Yuklanmoqda...</p>
  const fmt = (n) => new Intl.NumberFormat('uz-UZ').format(Math.round(n))

  const handleExport = async () => {
    setExporting(true)
    await onExport(exportMonth || null)
    setExporting(false)
  }

  const expCats = stats.byCategory?.filter(c => c.type === 'expense' && c.total > 0) || []
  const incCats = stats.byCategory?.filter(c => c.type === 'income' && c.total > 0) || []
  const maxExp = Math.max(...expCats.map(c => c.total), 1)
  const maxInc = Math.max(...incCats.map(c => c.total), 1)

  return (
    <div className="dashboard">
      <div className="stats-grid">
        <div className="stat-card income">
          <span className="stat-icon">📈</span>
          <span className="stat-label">Jami kirim</span>
          <span className="stat-value">{fmt(stats.total_income)}</span>
          <span className="stat-unit">so'm</span>
        </div>
        <div className="stat-card expense">
          <span className="stat-icon">📉</span>
          <span className="stat-label">Jami chiqim</span>
          <span className="stat-value">{fmt(stats.total_expense)}</span>
          <span className="stat-unit">so'm</span>
        </div>
        <div className={`stat-card balance ${stats.balance >= 0 ? 'positive' : 'negative'}`}>
          <span className="stat-icon">{stats.balance >= 0 ? '✅' : '⚠️'}</span>
          <span className="stat-label">Balans</span>
          <span className="stat-value">{fmt(Math.abs(stats.balance))}</span>
          <span className="stat-unit">{stats.balance >= 0 ? "so'm foyda" : "so'm zarar"}</span>
        </div>
      </div>

      {expCats.length > 0 && (
        <div className="category-section">
          <h2>📉 Chiqimlar kategoriya bo'yicha</h2>
          {expCats.map(c => (
            <div key={c.name} className="cat-row">
              <span className="cat-icon">{c.icon}</span>
              <div className="cat-info">
                <div className="cat-top">
                  <span className="cat-name">{c.name}</span>
                  <span className="cat-val red">{fmt(c.total)} so'm</span>
                </div>
                <div className="bar-track">
                  <div className="bar expense-bar" style={{width:`${(c.total/maxExp)*100}%`}} />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {incCats.length > 0 && (
        <div className="category-section">
          <h2>📈 Kirimlar kategoriya bo'yicha</h2>
          {incCats.map(c => (
            <div key={c.name} className="cat-row">
              <span className="cat-icon">{c.icon}</span>
              <div className="cat-info">
                <div className="cat-top">
                  <span className="cat-name">{c.name}</span>
                  <span className="cat-val green">{fmt(c.total)} so'm</span>
                </div>
                <div className="bar-track">
                  <div className="bar income-bar" style={{width:`${(c.total/maxInc)*100}%`}} />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="export-card">
        <div className="export-left">
          <span className="export-title">📊 Excel hisobot</span>
          <span className="export-desc">Tranzaksiyalar + qarzlar</span>
        </div>
        <div className="export-right">
          <input type="month" value={exportMonth} onChange={e => setExportMonth(e.target.value)} className="month-input" />
          <button className="export-btn" onClick={handleExport} disabled={exporting}>
            {exporting ? '...' : '⬇ Excel'}
          </button>
        </div>
      </div>

      {stats.monthly?.length > 0 && (
        <div className="monthly-section">
          <h2>Oylik ko'rsatkichlar</h2>
          {stats.monthly.map(m => (
            <div key={m.month} className="monthly-row">
              <span className="month-label">{m.month}</span>
              <div className="month-bars">
                <div className="bar-row">
                  <span className="bar-label">Kirim</span>
                  <div className="bar-track"><div className="bar income-bar" style={{width:`${Math.min((m.income/(m.income+m.expense+1))*100,100)}%`}}/></div>
                  <span className="bar-val income-text">+{fmt(m.income)}</span>
                </div>
                <div className="bar-row">
                  <span className="bar-label">Chiqim</span>
                  <div className="bar-track"><div className="bar expense-bar" style={{width:`${Math.min((m.expense/(m.income+m.expense+1))*100,100)}%`}}/></div>
                  <span className="bar-val expense-text">-{fmt(m.expense)}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
