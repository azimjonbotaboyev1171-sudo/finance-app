import { useState, useEffect } from 'react'
import Login from './components/Login'
import Dashboard from './components/Dashboard'
import TransactionForm from './components/TransactionForm'
import TransactionList from './components/TransactionList'
import Loans from './components/Loans'
import './App.css'

const API = 'http://localhost:3001/api'

export default function App() {
  const [token, setToken] = useState(() => localStorage.getItem('fin_token') || '')
  const [shops, setShops] = useState([])
  const [activeShop, setActiveShop] = useState(null)
  const [transactions, setTransactions] = useState([])
  const [categories, setCategories] = useState([])
  const [stats, setStats] = useState(null)
  const [loans, setLoans] = useState([])
  const [tab, setTab] = useState('dashboard')
  const [month, setMonth] = useState('')

  const headers = { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }

  const fetchAll = async () => {
    const q = new URLSearchParams()
    if (activeShop) q.set('shop_id', activeShop)
    if (month) q.set('month', month)
    const qs = q.toString() ? '?' + q : ''
    const lq = activeShop ? `?shop_id=${activeShop}` : ''
    try {
      const [t, c, s, sh, l] = await Promise.all([
        fetch(`${API}/transactions${qs}`, { headers }).then(r => r.json()),
        fetch(`${API}/categories`, { headers }).then(r => r.json()),
        fetch(`${API}/stats${qs}`, { headers }).then(r => r.json()),
        fetch(`${API}/shops`, { headers }).then(r => r.json()),
        fetch(`${API}/loans${lq}`, { headers }).then(r => r.json()),
      ])
      setTransactions(Array.isArray(t) ? t : [])
      setCategories(Array.isArray(c) ? c : [])
      setStats(s)
      setShops(Array.isArray(sh) ? sh : [])
      setLoans(Array.isArray(l) ? l : [])
    } catch(e) { console.error(e) }
  }

  useEffect(() => { if (token) fetchAll() }, [token, activeShop, month])

  const handleLogin = (t) => { localStorage.setItem('fin_token', t); setToken(t) }
  const handleLogout = () => { localStorage.removeItem('fin_token'); setToken('') }

  const addTransaction = async (data) => {
    await fetch(`${API}/transactions`, { method: 'POST', headers, body: JSON.stringify(data) })
    fetchAll()
  }
  const deleteTransaction = async (id) => {
    if (!confirm("O'chirishni tasdiqlaysizmi?")) return
    await fetch(`${API}/transactions/${id}`, { method: 'DELETE', headers })
    fetchAll()
  }
  const addLoan = async (data) => {
    await fetch(`${API}/loans`, { method: 'POST', headers, body: JSON.stringify(data) })
    fetchAll()
  }
  const payLoan = async (loanId, data) => {
    await fetch(`${API}/loans/${loanId}/pay`, { method: 'POST', headers, body: JSON.stringify(data) })
    fetchAll()
  }
  const deleteLoan = async (id) => {
    if (!confirm("Qarzni o'chirishni tasdiqlaysizmi?")) return
    await fetch(`${API}/loans/${id}`, { method: 'DELETE', headers })
    fetchAll()
  }
  const exportExcel = async (m) => {
    const q = new URLSearchParams()
    if (activeShop) q.set('shop_id', activeShop)
    if (m) q.set('month', m)
    const res = await fetch(`${API}/export?${q}`, { headers })
    const blob = await res.blob()
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url; a.download = `hisobot_${m||'barchasi'}.xlsx`; a.click()
    URL.revokeObjectURL(url)
  }

  const totalLoanRemaining = loans.filter(l => l.remaining > 0).reduce((s, l) => s + l.remaining, 0)

  if (!token) return <Login onLogin={handleLogin} />

  return (
    <div className="app">
      <header className="header">
        <div className="header-top">
          <div className="header-brand">
            <span className="brand-icon">💰</span>
            <h1>Finance Admin</h1>
          </div>
          <button className="logout-btn" onClick={handleLogout}>↩</button>
        </div>

        <div className="shop-tabs">
          <button className={!activeShop ? 'shop-active' : ''} onClick={() => setActiveShop(null)}>🏪 Hammasi</button>
          {shops.map(s => (
            <button key={s.id} className={activeShop === s.id ? 'shop-active' : ''} onClick={() => setActiveShop(s.id)}>
              {s.name}
            </button>
          ))}
        </div>

        <div className="header-controls">
          <input type="month" value={month} onChange={e => setMonth(e.target.value)} className="month-filter" />
          {month && <button className="clear-month" onClick={() => setMonth('')}>✕</button>}
        </div>

        <nav className="nav">
          <button className={tab === 'dashboard' ? 'active' : ''} onClick={() => setTab('dashboard')}>📊</button>
          <button className={tab === 'add' ? 'active' : ''} onClick={() => setTab('add')}>+ Qo'shish</button>
          <button className={tab === 'history' ? 'active' : ''} onClick={() => setTab('history')}>📋 Tarix</button>
          <button className={tab === 'loans' ? 'active' : ''} onClick={() => setTab('loans')}>
            💸 Qarz {totalLoanRemaining > 0 && <span className="loan-badge">{Math.round(totalLoanRemaining/1000)}k</span>}
          </button>
        </nav>
      </header>

      <main className="main">
        {tab === 'dashboard' && <Dashboard stats={stats} onExport={exportExcel} month={month} />}
        {tab === 'add' && <TransactionForm categories={categories} shops={shops} activeShop={activeShop} onAdd={addTransaction} onDone={() => setTab('history')} />}
        {tab === 'history' && <TransactionList transactions={transactions} onDelete={deleteTransaction} onExport={exportExcel} month={month} />}
        {tab === 'loans' && <Loans loans={loans} shops={shops} activeShop={activeShop} onAdd={addLoan} onPay={payLoan} onDelete={deleteLoan} />}
      </main>
    </div>
  )
}
