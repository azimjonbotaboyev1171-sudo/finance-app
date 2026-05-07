import { useState } from 'react'

const API = 'http://localhost:3001/api'

export default function Login({ onLogin }) {
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const submit = async () => {
    if (!password) return
    setLoading(true)
    setError('')
    try {
      const res = await fetch(`${API}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password })
      })
      const data = await res.json()
      if (data.token) {
        onLogin(data.token)
      } else {
        setError("Parol noto'g'ri")
      }
    } catch {
      setError('Server bilan bog\'lanib bo\'lmadi')
    }
    setLoading(false)
  }

  const handleKey = (e) => { if (e.key === 'Enter') submit() }

  return (
    <div className="login-wrap">
      <div className="login-card">
        <div className="login-icon">💰</div>
        <h1>Finance Admin</h1>
        <p>Kirish uchun parolni yozing</p>
        <input
          type="password"
          placeholder="Parol"
          value={password}
          onChange={e => setPassword(e.target.value)}
          onKeyDown={handleKey}
          autoFocus
        />
        {error && <p className="login-error">{error}</p>}
        <button onClick={submit} disabled={loading}>
          {loading ? 'Kirilmoqda...' : 'Kirish'}
        </button>
      </div>
    </div>
  )
}
