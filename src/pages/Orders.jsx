import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase, money } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import Stepper from '../components/Stepper'
import { orderStage, stageInfo, shortId, fmtDateTime } from '../lib/adminStats'

const STEPS = ['Захиалга үүссэн', 'Төлбөр баталгаажсан', 'Хүргэлтэнд гарсан', 'Хүргэгдсэн']
const CURRENT = { pending: 1, processing: 2, shipping: 3, delivered: 4 } // төлөв бүрт хэд дэх алхам идэвхтэй

export default function Orders() {
  const { user } = useAuth()
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    await supabase.rpc('expire_pending_orders')   // 10 минутын дотор төлөгдөөгүйг цуцална
    const { data, error } = await supabase.from('orders')
      .select('id, total, status, delivery_status, created_at, paid_at, shipped_at, delivered_at, cancelled_at, address, customer_name, customer_phone, order_items(quantity, price, products(name, image_url))')
      .eq('user_id', user.id).order('created_at', { ascending: false })
    if (error) setError(error.message)
    setOrders(data ?? []); setLoading(false)
  }, [user.id])

  // Хүргэлтийн төлөв солигдохыг 30 секунд тутамд шинэчилнэ
  useEffect(() => {
    load()
    const t = setInterval(load, 30000)
    return () => clearInterval(t)
  }, [load])

  if (loading) return <p className="py-20 text-center text-stone-500">Ачаалж байна...</p>
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="mb-6 text-3xl font-bold">Миний захиалга</h1>
      {error && <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">Алдаа: {error}</p>}
      {orders.length === 0 ? (
        <div className="py-16 text-center text-stone-500"><p className="mb-4">Захиалга байхгүй байна.</p><Link to="/products" className="btn-gold">Бүтээгдэхүүн үзэх</Link></div>
      ) : (
        <div className="space-y-4">
          {orders.map((o) => {
            const stage = orderStage(o)
            const info = stageInfo(stage)
            const times = [['Захиалсан', o.created_at], ['Төлбөр төлөгдсөн', o.paid_at], ['Хүргэлтэнд гарсан', o.shipped_at], ['Хүргэгдсэн', o.delivered_at], ['Цуцлагдсан', o.cancelled_at]].filter(([, t]) => t)
            return (
              <section key={o.id} className="rounded-2xl border border-stone-200 bg-white p-5">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold">{shortId(o.id)}</p>
                    <p className="text-xs text-stone-500">{fmtDateTime(o.created_at)}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-gold">{money(o.total)}</p>
                    <span className={`rounded-full px-2.5 py-0.5 text-xs ${info.badge}`}>{info.label}</span>
                  </div>
                </div>

                {stage === 'cancelled'
                  ? <p className="mb-4 rounded-lg bg-stone-50 p-3 text-sm text-stone-600">Төлбөр төлөгдөөгүй тул захиалга цуцлагдсан.</p>
                  : <div className="mb-4"><Stepper steps={STEPS} current={CURRENT[stage]} /></div>}

                {stage === 'pending' && <p className="mb-4 rounded-lg bg-amber-50 p-3 text-sm">Төлбөр хүлээгдэж байна. Захиалгаас хойш 10 минутын дотор төлөөгүй бол автоматаар цуцлагдана.</p>}

                <ul className="mb-4 space-y-2">
                  {(o.order_items ?? []).map((it, i) => (
                    <li key={i} className="flex items-center gap-3 text-sm">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-stone-50">
                        {it.products?.image_url && <img src={it.products.image_url} alt="" className="h-full w-full object-contain" />}
                      </div>
                      <span className="min-w-0 flex-1 truncate">{it.products?.name ?? 'Устгагдсан бүтээгдэхүүн'}</span>
                      <span className="text-stone-500">× {it.quantity}</span>
                    </li>
                  ))}
                </ul>

                <div className="grid gap-3 border-t border-stone-100 pt-3 text-sm sm:grid-cols-2">
                  <div>
                    <p className="mb-1 text-xs text-stone-500">Хүргэлтийн хаяг</p>
                    <p>{o.address || '-'}</p>
                    <p className="text-stone-500">{o.customer_name} {o.customer_phone && `· ${o.customer_phone}`}</p>
                  </div>
                  <div>
                    <p className="mb-1 text-xs text-stone-500">Явц</p>
                    <ul className="space-y-0.5 text-stone-600">
                      {times.map(([label, t]) => <li key={label}>{label}: {fmtDateTime(t)}</li>)}
                    </ul>
                  </div>
                </div>
              </section>
            )
          })}
        </div>)}
    </div>
  )
}