import { useState } from 'react'
import { useCart } from '../context/CartContext'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../components/Toast'
import { money, supabase } from '../lib/supabase'
import { Link } from 'react-router-dom'
import PaymentBox from '../components/PaymentBox'

const PHONE_RE = /^[0-9]{8}$/

export default function Cart() {
  const { rows, loading, total, count, unit, setQty, remove, reload } = useCart()
  const { profile } = useAuth()
  const toast = useToast()
  const [step, setStep] = useState('cart')   // cart | form | pay
  const [orderId, setOrderId] = useState(null)
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)
  const [f, setF] = useState({ last_name: '', first_name: '', phone: '', address: '' })
  const locked = step !== 'cart'   // захиалга эхэлсэн үед сагсыг өөрчлөхгүй

  const change = async (r, q) => {
    if (q < 1) return
    if (r.products && q > r.products.stock) return toast('Үлдэгдлээс хэтрэх боломжгүй', 'error')
    const { error } = await setQty(r.id, q)
    if (error) toast(error.message, 'error')
  }
  const del = async (id) => { const { error } = await remove(id); toast(error ? error.message : 'Сагснаас хаслаа', error ? 'error' : 'ok') }

  // "Захиалах" дарахад бүртгэлийн овог, нэр, утсыг бөглөсөн форм гарна
  const openForm = () => {
    setF({
      last_name: profile?.last_name ?? '',
      first_name: profile?.first_name ?? '',
      phone: profile?.phone ?? '',
      address: '',
    })
    setStep('form')
  }

  const pay = async () => {
    if (f.last_name.trim().length < 2) return toast('Овгоо оруулна уу', 'error')
    if (f.first_name.trim().length < 2) return toast('Нэрээ оруулна уу', 'error')
    if (!PHONE_RE.test(f.phone)) return toast('Утасны дугаар 8 оронтой байх ёстой', 'error')
    if (f.address.trim().length < 10) return toast('Хүргэлтийн хаягаа дэлгэрэнгүй оруулна уу', 'error')
    setBusy(true)
    const { data: id, error } = await supabase.rpc('create_order')
    if (error) { setBusy(false); return toast(error.message, 'error') }
    const { error: e2 } = await supabase.rpc('set_order_delivery', {
      p_order: id,
      p_last_name: f.last_name.trim(),
      p_first_name: f.first_name.trim(),
      p_phone: f.phone,
      p_address: f.address.trim(),
    })
    setBusy(false)
    if (e2) return toast(e2.message, 'error')
    setOrderId(id)
    setStep('pay')
  }

  // Цуцлах: төлбөрийн алхам дээр бол захиалгыг цуцлагдсан төлөвт оруулна
  const cancel = async () => {
    if (orderId) {
      setBusy(true)
      const { error } = await supabase.rpc('cancel_order', { p_order: orderId })
      setBusy(false)
      if (error) return toast(error.message, 'error')
      toast('Захиалга цуцлагдлаа')
    }
    setOrderId(null)
    setStep('cart')
  }

  const handlePaid = () => {
    setDone(true)
    toast('Төлбөр төлөгдлөө', 'ok')
    reload()
  }

  if (done)
    return (
      <div className="mx-auto max-w-3xl rounded-2xl border border-green-200 bg-green-50 p-10 text-center">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-green-500 text-3xl text-white">✓</div>
        <h1 className="mb-2 font-serif text-2xl font-bold text-green-800">Захиалга амжилттай</h1>
        <p className="mb-1 text-green-700">Төлбөр төлөгдлөө. Худалдан авалт хийсэнд баярлалаа!</p>
        <p className="mb-6 text-sm text-green-700">Хүргэлтийн хаяг: {f.address}</p>
        <Link to="/products" className="btn-gold">Үргэлжлүүлэн үзэх</Link>
      </div>
    )

  if (loading && rows.length === 0) return <p className="py-20 text-center text-stone-500">Ачаалж байна...</p>
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="mb-6 font-serif text-3xl font-bold">Сагс {count > 0 && <span className="text-lg text-stone-500">({count})</span>}</h1>
      {rows.length === 0 ? (
        <div className="py-16 text-center text-stone-500"><p className="mb-4">Сагс хоосон байна.</p><Link to="/products" className="btn-gold">Бүтээгдэхүүн үзэх</Link></div>
      ) : (
        <>
          <ul className="divide-y divide-stone-200 rounded-2xl border border-stone-200 bg-white">
            {rows.map((r) => (
              <li key={r.id} className="p-4">
                <div className="flex items-center gap-4">
                  {r.products
                    ? <img src={r.products.image_url} alt="" className="h-20 w-20 shrink-0 rounded-xl object-cover" />
                    : <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-xs text-gold">Хослол</div>}
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{r.products ? r.products.name : `Хослол: ${r.sets?.name}`}</p>
                    <p className="text-sm text-stone-500">{money(unit(r))}</p>
                    <div className="mt-2 inline-flex items-center rounded-full border border-stone-300">
                      <button className="h-8 w-8 hover:bg-stone-100 rounded-l-full disabled:opacity-40" disabled={locked} onClick={() => change(r, r.quantity - 1)} aria-label="Хасах">−</button>
                      <span className="w-8 text-center text-sm">{r.quantity}</span>
                      <button className="h-8 w-8 hover:bg-stone-100 rounded-r-full disabled:opacity-40" disabled={locked} onClick={() => change(r, r.quantity + 1)} aria-label="Нэмэх">+</button>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold">{money(unit(r) * r.quantity)}</p>
                    {!locked && <button className="mt-2 text-sm text-red-600 hover:underline" onClick={() => del(r.id)}>Хасах</button>}
                  </div>
                </div>
                {r.sets && (
                  <div className="mt-3 flex gap-2 overflow-x-auto pl-24">
                    {r.sets.set_items.map((i, k) => <img key={k} src={i.products.image_url} alt={i.products.name} title={i.products.name} className="h-12 w-12 rounded-lg object-cover" />)}
                  </div>)}
              </li>
            ))}
          </ul>

          <div className="mt-4 rounded-2xl border border-stone-200 bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-lg font-semibold">Нийт: <span className="text-gold">{money(total)}</span></span>
              {step === 'cart' && <button className="btn-dark" onClick={openForm}>Захиалах</button>}
            </div>

            {step === 'form' && (
              <div className="mt-4 space-y-3 border-t border-stone-200 pt-4">
                <h2 className="font-semibold">Захиалгын мэдээлэл</h2>
                <div className="grid grid-cols-2 gap-3">
                  <label className="block text-sm text-stone-600">Овог
                    <input className="input mt-1" value={f.last_name} onChange={(e) => setF({ ...f, last_name: e.target.value })} />
                  </label>
                  <label className="block text-sm text-stone-600">Нэр
                    <input className="input mt-1" value={f.first_name} onChange={(e) => setF({ ...f, first_name: e.target.value })} />
                  </label>
                </div>
                <label className="block text-sm text-stone-600">Утас
                  <input className="input mt-1" type="tel" inputMode="numeric" maxLength={8} value={f.phone}
                    onChange={(e) => setF({ ...f, phone: e.target.value.replace(/\D/g, '') })} />
                </label>
                <label className="block text-sm text-stone-600">Хүргэлтийн хаяг
                  <textarea className="input mt-1 min-h-20 resize-y placeholder:text-stone-400" rows={3}
                    placeholder="Дүүрэг, хороо, байр, тоот"
                    value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} />
                </label>
                <div className="flex flex-wrap justify-end gap-2 pt-1">
                  <button className="btn-line" onClick={cancel} disabled={busy}>Цуцлах</button>
                  <button className="btn-gold" onClick={pay} disabled={busy}>{busy ? 'Үүсгэж байна...' : 'Төлбөр төлөх'}</button>
                </div>
              </div>
            )}

            {step === 'pay' && orderId && (
              <div className="mt-4 space-y-4 border-t border-stone-200 pt-4">
                <div className="rounded-xl bg-stone-50 p-3 text-sm text-stone-600">
                  <p><span className="text-stone-500">Хүлээн авагч:</span> {f.last_name} {f.first_name}, {f.phone}</p>
                  <p><span className="text-stone-500">Хаяг:</span> {f.address}</p>
                </div>
                <PaymentBox orderId={orderId} onPaid={handlePaid} />
                <div className="text-center">
                  <button className="btn-line" onClick={cancel} disabled={busy}>Захиалга цуцлах</button>
                </div>
              </div>
            )}
          </div>
        </>)}
    </div>
  )
}
