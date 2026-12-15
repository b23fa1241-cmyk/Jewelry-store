import { useEffect, useState } from 'react'
import { useCart } from '../context/CartContext'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../components/Toast'
import { money, supabase } from '../lib/supabase'
import { Link } from 'react-router-dom'
import PaymentBox from '../components/PaymentBox'
import CheckoutModal from '../components/CheckoutModal'
import Stepper from '../components/Stepper'

const PAY_MINUTES = 10   // төлбөр төлөх хугацаа
const STEPS = ['Захиалга үүсгэх', 'Төлбөр төлөх', 'Төлбөр баталгаажсан']
const mmss = (ms) => {
  const s = Math.max(0, Math.ceil(ms / 1000))
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
}

export default function Cart() {
  const { rows, loading, total, count, unit, setQty, remove, reload } = useCart()
  const { profile } = useAuth()
  const toast = useToast()
  const [orderId, setOrderId] = useState(null)
  const [creating, setCreating] = useState(false)
  const [done, setDone] = useState(false)
  const [showCheckout, setShowCheckout] = useState(false)
  const [shipAddress, setShipAddress] = useState('')
  const [deadline, setDeadline] = useState(null)
  const [left, setLeft] = useState(0)
  const [expired, setExpired] = useState(false)

  // Төлбөрийн 10 минутын тоолуур: дуусахад төлөгдөөгүй захиалгыг цуцална
  useEffect(() => {
    if (!orderId || !deadline || done) return
    const tick = () => {
      const ms = deadline - Date.now()
      if (ms <= 0) {
        setLeft(0); setExpired(true)
        supabase.rpc('expire_pending_orders')
        return true
      }
      setLeft(ms)
      return false
    }
    if (tick()) return
    const t = setInterval(() => { if (tick()) clearInterval(t) }, 1000)
    return () => clearInterval(t)
  }, [orderId, deadline, done])

  const change = async (r, q) => {
    if (q < 1) return
    if (r.products && q > r.products.stock) return toast('Үлдэгдлээс хэтрэх боломжгүй', 'error')
    const { error } = await setQty(r.id, q)
    if (error) toast(error.message, 'error')
  }
  const del = async (id) => { const { error } = await remove(id); toast(error ? error.message : 'Сагснаас хаслаа', error ? 'error' : 'ok') }

  const resetOrder = () => { setOrderId(null); setDeadline(null); setExpired(false) }

  // Захиалах цонхноос "Төлбөр төлөх" дарахад: захиалга үүсгээд (pending), хүргэлтийн мэдээллийг хадгална
  const placeOrder = async (address) => {
    setCreating(true)
    const { data, error } = await supabase.rpc('create_order')
    if (error) { setCreating(false); return toast(error.message, 'error') }
    const { error: shipError } = await supabase.rpc('set_order_shipping', {
      p_order: data,
      p_name: `${profile.last_name} ${profile.first_name}`,
      p_phone: profile.phone,
      p_address: address,
    })
    setCreating(false)
    if (shipError) return toast(shipError.message, 'error')
    setShipAddress(address)
    setOrderId(data)
    setExpired(false)
    setLeft(PAY_MINUTES * 60000)
    setDeadline(Date.now() + PAY_MINUTES * 60000)
    setShowCheckout(false)
  }

  const cancelOrder = async () => {
    const { error } = await supabase.rpc('cancel_my_order', { p_order: orderId })
    if (error) return toast(error.message, 'error')
    resetOrder()
    toast('Захиалга цуцлагдлаа')
  }

  const handlePaid = () => {
    setDone(true)
    toast('Төлбөр төлөгдлөө', 'ok')
    reload()
  }

  if (done)
    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="rounded-2xl border border-stone-200 bg-white p-4"><Stepper steps={STEPS} current={3} /></div>
        <div className="rounded-2xl border border-green-200 bg-green-50 p-10 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-green-500 text-3xl text-white">✓</div>
          <h1 className="mb-2 text-2xl font-bold text-green-800">Захиалга амжилттай</h1>
          <p className="mb-2 text-green-700">Төлбөр төлөгдлөө. Худалдан авалт хийсэнд баярлалаа!</p>
          {shipAddress && <p className="mb-6 text-sm text-green-700">Хүргэлтийн хаяг: {shipAddress}</p>}
          <div className="flex flex-wrap justify-center gap-3">
            <Link to="/orders" className="btn-line bg-white">Хүргэлтийн явц харах</Link>
            <Link to="/products" className="btn-gold">Бүтээгдэхүүн рүү буцах</Link>
          </div>
        </div>
      </div>
    )

  if (loading && rows.length === 0) return <p className="py-20 text-center text-stone-500">Ачаалж байна...</p>
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="mb-6 text-3xl font-bold">Сагс {count > 0 && <span className="text-lg text-stone-500">({count})</span>}</h1>
      {rows.length === 0 ? (
        <div className="py-16 text-center text-stone-500"><p className="mb-4">Сагс хоосон байна.</p><Link to="/products" className="btn-gold">Бүтээгдэхүүн үзэх</Link></div>
      ) : (
        <>
          <div className="mb-4 rounded-2xl border border-stone-200 bg-white p-4"><Stepper steps={STEPS} current={orderId ? 1 : 0} /></div>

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
                      <button className="h-8 w-8 rounded-l-full hover:bg-stone-100 disabled:opacity-40" disabled={!!orderId} onClick={() => change(r, r.quantity - 1)} aria-label="Хасах">−</button>
                      <span className="w-8 text-center text-sm">{r.quantity}</span>
                      <button className="h-8 w-8 rounded-r-full hover:bg-stone-100 disabled:opacity-40" disabled={!!orderId} onClick={() => change(r, r.quantity + 1)} aria-label="Нэмэх">+</button>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold">{money(unit(r) * r.quantity)}</p>
                    {!orderId && <button className="mt-2 text-sm text-red-600 hover:underline" onClick={() => del(r.id)}>Хасах</button>}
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
              {!orderId && <button className="btn-dark" onClick={() => setShowCheckout(true)}>Захиалах</button>}
            </div>

            {orderId && (
              <div className="mt-4">
                <div className="mb-4 rounded-lg bg-stone-50 p-3 text-sm text-stone-600">
                  <p><span className="text-stone-500">Хүлээн авагч:</span> {profile?.last_name} {profile?.first_name}, {profile?.phone}</p>
                  <p><span className="text-stone-500">Хаяг:</span> {shipAddress}</p>
                </div>
                {expired ? (
                  <div className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
                    <p className="mb-3 font-medium">Төлбөрийн хугацаа ({PAY_MINUTES} минут) дууслаа. Захиалга цуцлагдлаа.</p>
                    <button className="btn-dark" onClick={resetOrder}>Дахин захиалах</button>
                  </div>
                ) : (
                  <>
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-amber-50 p-3 text-sm">
                      <span>Төлбөр хүлээж байна. Үлдсэн хугацаа: <b className="text-gold">{mmss(left)}</b></span>
                      <button className="text-xs text-stone-500 underline hover:text-red-600" onClick={cancelOrder}>Захиалгаа цуцлах</button>
                    </div>
                    <PaymentBox orderId={orderId} onPaid={handlePaid} />
                  </>)}
              </div>)}
          </div>
        </>)}

      <CheckoutModal open={showCheckout} total={total} busy={creating} onSubmit={placeOrder} onClose={() => setShowCheckout(false)} />
    </div>
  )
}