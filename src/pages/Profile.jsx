import { useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../components/Toast'
import { supabase } from '../lib/supabase'

const PHONE_RE = /^[0-9]{8}$/

export default function Profile() {
  const { user, profile, refreshProfile } = useAuth()
  const toast = useToast()
  const [f, setF] = useState({ last_name: '', first_name: '', phone: '', email: '' })
  const [editing, setEditing] = useState(false)
  const [busy, setBusy] = useState(false)

  // profile ачаалагдсаны дараа формыг бөглөнө
  const fill = () => setF({
    last_name: profile?.last_name ?? '',
    first_name: profile?.first_name ?? '',
    phone: profile?.phone ?? '',
    email: user?.email ?? '',
  })
  useEffect(fill, [profile, user])   // eslint-disable-line react-hooks/exhaustive-deps

  const set = (k) => (e) => setF({ ...f, [k]: k === 'phone' ? e.target.value.replace(/\D/g, '') : e.target.value })

  const save = async (e) => {
    e.preventDefault()
    if (f.last_name.trim().length < 2) return toast('Овгоо оруулна уу', 'error')
    if (f.first_name.trim().length < 2) return toast('Нэрээ оруулна уу', 'error')
    if (!PHONE_RE.test(f.phone)) return toast('Утасны дугаар 8 оронтой байх ёстой', 'error')
    if (!/^\S+@\S+\.\S+$/.test(f.email)) return toast('Имэйл буруу байна', 'error')
    setBusy(true)
    const { error } = await supabase.from('profiles').update({
      last_name: f.last_name.trim(), first_name: f.first_name.trim(), phone: f.phone,
    }).eq('id', user.id)
    if (error) { setBusy(false); return toast(error.message, 'error') }

    // Имэйл солих үед Supabase шинэ хаяг руу баталгаажуулах линк илгээнэ
    if (f.email.trim() !== user.email) {
      const { error: e2 } = await supabase.auth.updateUser({ email: f.email.trim() })
      if (e2) { setBusy(false); return toast(e2.message, 'error') }
      toast('Шинэ имэйл рүү баталгаажуулах линк илгээлээ')
    }
    await refreshProfile()
    setBusy(false)
    setEditing(false)
    toast('Мэдээлэл шинэчлэгдлээ')
  }

  const Row = ({ label, value }) => (
    <div className="flex justify-between border-b border-stone-100 py-3 text-sm last:border-0">
      <span className="text-stone-500">{label}</span>
      <span className="font-medium">{value || <span className="text-stone-400">—</span>}</span>
    </div>
  )

  return (
    <div className="mx-auto max-w-md">
      <h1 className="mb-6 font-serif text-3xl font-bold">Профайл</h1>
      <div className="rounded-2xl border border-stone-200 bg-white p-6">
        <div className="mb-5 flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-amber-50 text-xl font-semibold text-gold">
            {(f.first_name || user?.email || '?')[0].toUpperCase()}
          </div>
          <div>
            <p className="text-lg font-semibold">{[profile?.last_name, profile?.first_name].filter(Boolean).join(' ') || 'Нэргүй'}</p>
            <p className="text-sm text-stone-500">{user?.email}</p>
          </div>
        </div>

        {!editing ? (
          <>
            <Row label="Овог" value={profile?.last_name} />
            <Row label="Нэр" value={profile?.first_name} />
            <Row label="Утас" value={profile?.phone} />
            <Row label="Имэйл" value={user?.email} />
            <button className="btn-gold mt-5 w-full" onClick={() => setEditing(true)}>Мэдээлэл засах</button>
          </>
        ) : (
          <form onSubmit={save} className="space-y-3">
            <label className="block text-sm text-stone-600">Овог
              <input className="input mt-1" value={f.last_name} onChange={set('last_name')} />
            </label>
            <label className="block text-sm text-stone-600">Нэр
              <input className="input mt-1" value={f.first_name} onChange={set('first_name')} />
            </label>
            <label className="block text-sm text-stone-600">Утас
              <input className="input mt-1" type="tel" inputMode="numeric" maxLength={8} value={f.phone} onChange={set('phone')} />
            </label>
            <label className="block text-sm text-stone-600">Имэйл
              <input className="input mt-1" type="email" value={f.email} onChange={set('email')} />
            </label>
            <div className="flex gap-2 pt-2">
              <button type="button" className="btn-line flex-1" onClick={() => { fill(); setEditing(false) }}>Болих</button>
              <button className="btn-gold flex-1" disabled={busy}>{busy ? 'Хадгалж байна...' : 'Хадгалах'}</button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
