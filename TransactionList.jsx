import { useState } from 'react'

export default function TransactionList({ transactions, onDelete, onExport, month }) {
  const [filter, setFilter] = useState('all')
  const [exporting, setExporting] = useState(false)
  const fmt = (n) => new Intl.NumberFormat('uz-UZ').format(Math.round(n))
  const filtered = transactions.filter(t => filter === 'all' ? true : t.type === filter)

  const handleExport = async () => {
    setExporting(true)
    await onExport(month || null)
    setExporting(false)
  }

  return (
    <div className="list-wrap">
      <div className="list-header">
        <h2>Tarix <span className="tx-count">{filtered.length}</span></h2>
        <div className="list-actions">
          <div className="filter-btns">
            {['all','income','expense'].map(f => (
              <button key={f} className={filter === f ? 'active' : ''} onClick={() => setFilter(f)}>
                {f === 'all' ? 'Barchasi' : f === 'income' ? '📈 Kirim' : '📉 Chiqim'}
              </button>
            ))}
          </div>
          <button className="export-btn-sm" onClick={handleExport} disabled={exporting}>
            {exporting ? '...' : '⬇ Excel'}
          </button>
        </div>
      </div>

      {filtered.length === 0 && (
        <div className="empty"><span>📭</span><p>Tranzaksiya yo'q</p></div>
      )}

      <div className="tx-list">
        {filtered.map(t => (
          <div key={t.id} className={`tx-row ${t.type}`}>
            <div className="tx-icon">{t.category_icon || (t.type === 'income' ? '📈' : '📉')}</div>
            <div className="tx-info">
              <span className="tx-cat">{t.category_name || 'Kategoriyasiz'}</span>
              {t.shop_name && <span className="tx-shop">{t.shop_name}</span>}
              {t.note && <span className="tx-note">{t.note}</span>}
            </div>
            <div className="tx-right">
              <span className={`tx-amount ${t.type}`}>{t.type === 'income' ? '+' : '-'}{fmt(t.amount)}</span>
              <span className="tx-date">{t.date}</span>
            </div>
            <button className="tx-del" onClick={() => onDelete(t.id)}>×</button>
          </div>
        ))}
      </div>
    </div>
  )
}
