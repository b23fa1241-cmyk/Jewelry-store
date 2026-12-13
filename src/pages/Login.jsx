import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../components/Toast'

const TITLES = { login: 'Нэвтрэх', register: 'Бүртгүүлэх', reset: 'Нууц үг сэргээх', update: 'Шинэ нууц үг' }
const PHONE_RE = /^[0-9]{8}$/   // Монгол утасны дугаар: 8 оронтой

export default function Login({ mode }) {
  const { signIn, signUp, resetPassword, updatePassword } = useAuth()
  const toast = useToast()
  const nav = useNavigate()
  const [f, setF] = useState({ last_name: '', first_name: '', email: '', password: '', phone: '' })
  const [busy, setBusy] = useState(false)
  const [show, setShow] = useState(false)   // нууц үгийг харуулах эсэх
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    if (mode === 'register') {
      if (f.last_name.trim().length < 2) return toast('Овгоо оруулна уу', 'error')
      if (f.first_name.trim().length < 2) return toast('Нэрээ оруулна уу', 'error')
    }
    if (mode !== 'update' && !/^\S+@\S+\.\S+$/.test(f.email)) return toast('Имэйл буруу байна', 'error')
    if (mode !== 'reset' && f.password.length < 6) return toast('Нууц үг 6+ тэмдэгт байх ёстой', 'error')
    if (mode === 'register' && !PHONE_RE.test(f.phone.trim())) return toast('Утасны дугаар 8 оронтой байх ёстой', 'error')
    setBusy(true)
    let res
    if (mode === 'login') res = await signIn(f.email, f.password)
    if (mode === 'register') res = await signUp(f.email, f.password, {
      last_name: f.last_name.trim(), first_name: f.first_name.trim(), phone: f.phone.trim(),
    })
    if (mode === 'reset') res = await resetPassword(f.email)
    if (mode === 'update') res = await updatePassword(f.password)
    setBusy(false)
    if (res.error) return toast(res.error.message, 'error')
    if (mode === 'reset') return toast('Сэргээх линк имэйлээр илгээгдлээ')
    toast(mode === 'register' ? 'Амжилттай бүртгэгдлээ' : 'Амжилттай')
    nav('/')
  }

  return (
    <form onSubmit={submit} className="mx-auto max-w-sm space-y-3 rounded-2xl border border-stone-200 bg-white p-6">
      <h1 className="font-serif text-2xl font-bold">{TITLES[mode]}</h1>
      {mode === 'register' && (
        <div className="grid grid-cols-2 gap-3">
          <input className="input" placeholder="Овог" value={f.last_name} onChange={set('last_name')} autoComplete="family-name" />
          <input className="input" placeholder="Нэр" value={f.first_name} onChange={set('first_name')} autoComplete="given-name" />
        </div>)}
      {mode !== 'update' && <input className="input" type="email" placeholder="Имэйл" value={f.email} onChange={set('email')} autoComplete="email" />}
      {mode !== 'reset' && (
        <div className="relative">
          <input className="input pr-20" type={show ? 'text' : 'password'} placeholder="Нууц үг" value={f.password} onChange={set('password')}
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />
          <button type="button" onClick={() => setShow(!show)} aria-pressed={show}
            aria-label={show ? 'Нууц үгийг нуух' : 'Нууц үгийг харах'}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-stone-500 hover:text-gold">
            {show ? 'Нуух' : 'Харах'}
          </button>
        </div>)}
      {mode === 'register' && (
        <input className="input" type="tel" inputMode="numeric" maxLength={8} placeholder="Утасны дугаар"
          value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value.replace(/\D/g, '') })} autoComplete="tel" />)}
      <button className="btn-gold w-full" disabled={busy}>{busy ? 'Түр хүлээнэ үү...' : TITLES[mode]}</button>
      <div className="flex justify-between text-sm text-stone-600">
        {mode === 'login' && <><Link to="/register">Бүртгүүлэх</Link><Link to="/reset">Нууц үгээ мартсан</Link></>}
        {mode === 'register' && <Link to="/login">Бүртгэлтэй юу? Нэвтрэх</Link>}
        {mode === 'reset' && <Link to="/login">Буцах</Link>}
      </div>
    </form>
  )
}
