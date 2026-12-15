import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { money } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { useToast } from './Toast'

// Захиалгын цонх: бүртгэлийн овог, нэр, утсыг харуулж, хүргэлтийн хаяг авна.
// "Төлбөр төлөх" дарахад onSubmit(address) дуудагдана (захиалга үүсгэх ажлыг Cart хийнэ).
export default function CheckoutModal({ open, total, busy, onSubmit, onClose }) {
  const { profile } = useAuth()
  const toast = useToast()
  const [address, setAddress] = useState('')

  const phone = profile?.phone ?? ''
  const complete = !!(profile?.last_name && profile?.first_name && /^\d{8}$/.test(phone))

  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && !busy && onClose()
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = '' }
  }, [open, busy, onClose])

  if (!open) return null

  const submit = () => {
    if (address.trim().length < 5) return toast('Хаягаа бүрэн оруулна уу', 'error')
    onSubmit(address.trim())
  }

  return (
    <div className="fixed inset-0 z-40 flex overflow-y-auto bg-stone-900/60 p-3 backdrop-blur-sm md:p-4" onClick={() => !busy && onClose()}>
      <div className="relative m-auto w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <h2 className="mb-4 text-xl font-bold">Захиалга</h2>

        {!complete && (
          <p className="mb-4 rounded-lg bg-amber-50 p-3 text-sm">
            Овог, нэр, утасны мэдээлэл дутуу байна. <Link to="/profile" className="font-medium text-gold underline" onClick={onClose}>Профайл</Link> дээрээ бөглөнө үү.
          </p>)}

        <div className="mb-4 space-y-3 text-sm">
          <div className="grid grid-cols-2 gap-3">
            <div><p className="mb-1 text-stone-500">Овог</p><p className="rounded-lg bg-stone-100 px-3 py-2">{profile?.last_name || '-'}</p></div>
            <div><p className="mb-1 text-stone-500">Нэр</p><p className="rounded-lg bg-stone-100 px-3 py-2">{profile?.first_name || '-'}</p></div>
          </div>
          <div><p className="mb-1 text-stone-500">Утас</p><p className="rounded-lg bg-stone-100 px-3 py-2">{phone || '-'}</p></div>
          <label className="block">
            <span className="mb-1 block text-stone-500">Хүргэлтийн хаяг</span>
            <textarea className="input" rows={3} placeholder="Дүүрэг, хороо, байр, тоот" value={address} onChange={(e) => setAddress(e.target.value)} />
          </label>
        </div>

        <div className="mb-4 flex justify-between border-t border-stone-200 pt-3 font-semibold">
          <span>Нийт дүн</span><span className="text-gold">{money(total)}</span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button className="btn-gold py-3" disabled={busy || !complete} onClick={submit}>{busy ? 'Түр хүлээнэ үү...' : 'Төлбөр төлөх'}</button>
          <button className="btn-line py-3" disabled={busy} onClick={onClose}>Цуцлах</button>
        </div>
      </div>
    </div>
  )
}