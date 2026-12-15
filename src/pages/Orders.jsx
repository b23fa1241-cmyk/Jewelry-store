import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase, money } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { orderStage, stageInfo, shortId, fmtDateTime } from '../lib/adminStats'

const STEPS = ['Захиалсан', 'Төлбөр төлсөн', 'Бэлтгэж байна', 'Хүргэлтэнд гарсан', 'Хүргэгдсэн']
// Төлөв бүрт аль алхам одоо болж буйг заана (0-ээс эхэлнэ)
const ACTIVE = { pending: 1, processing: 2, shipping: 3, delivered: 4 }

const MESSAGE = {
  pending: 'Төлбөр хүлээгдэж байна. Захиалгаас хойш 10 минутын дотор төлөөгүй бол автоматаар цуцлагдана.',
  processing: 'Төлбөр баталгаажлаа. Таны захиалгыг бэлтгэж байна. Хүргэлтэнд гармагц энд харагдана.',
  shipping: 'Таны захиалга хүргэлтэнд гарлаа.',
  delivered: 'Захиалга амжилттай хүргэгдлээ.',
}

function Progress({ order, stage }) {
  const active = ACTIVE[stage]
  const times = [order.created_at, order.paid_at, null, order.shipped_at, order.delivered_at]
  return (
    <ol className="grid grid-cols-5">
      {STEPS.map((label, i) => {
        const done = i < active || (stage === 'delivered' && i === active)
        const current = i === active && !done
        return (
          <li key={label} className="relative flex flex-col items-center text-center">
            {i < STEPS.length - 1 && (
              <span className={`absolute left-1/2 top-3 h-0.5 w-full ${i < active ? 'bg-gold' : 'bg-stone-200'}`} />
            )}
            <span className={`relative z-10 flex h-6 w-6 items-center justify-center rounded-full border-2 text-xs
              ${done ? 'border-gold bg-gold text-white' : current ? 'border-gold bg-white' : 'border-stone-200 bg-white'}`}>
              {done ? '✓' : current ? <span className="h-2 w-2 rounded-full bg-gold" /> : null}
            </span>
            <span className={`mt-2 px-0.5 text-[11px] leading-tight sm:text-xs ${current ? 'font-semibold text-ink' : done ? 'text-stone-700' : 'text-stone-400'}`}>{label}</span>
            {times[i] && <span className="mt-0.5 text-[10px] leading-tight text-stone-400 sm:text-[11px]">{fmtDateTime(times[i])}</span>}
          </li>
        )
      })}
    </ol>
  )
}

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
            const cancelled = stage === 'cancelled'
            return (
              <section key={o.id} className={`rounded-2xl border bg-white p-5 ${cancelled ? 'border-stone-200 opacity-80' : 'border-stone-200'}`}>
                <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-lg font-semibold">Захиалга {shortId(o.id)}</p>
                    <p className="text-xs text-stone-500">{fmtDateTime(o.created_at)}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-stone-500">Нийт дүн</p>
                    <p className="mb-1 text-lg font-semibold text-gold">{money(o.total)}</p>
                    <span className={`rounded-full px-2.5 py-0.5 text-xs ${info.badge}`}>{info.userLabel ?? info.label}</span>
                  </div>
                </div>

                {cancelled ? (
                  <p className="mb-4 rounded-lg bg-stone-50 p-3 text-sm text-stone-600">
                    Төлбөр төлөгдөөгүй тул захиалга цуцлагдсан{o.cancelled_at && ` (${fmtDateTime(o.cancelled_at)})`}.
                  </p>
                ) : (
                  <>
                    <p className="mb-4 rounded-lg bg-amber-50/70 p-3 text-sm text-stone-700">{MESSAGE[stage]}</p>
                    <div className="mb-5"><Progress order={o} stage={stage} /></div>
                  </>
                )}

                <ul className="mb-4 divide-y divide-stone-100 rounded-xl border border-stone-100">
                  {(o.order_items ?? []).map((it, i) => (
                    <li key={i} className="flex items-center gap-3 p-3 text-sm">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-stone-50">
                        {it.products?.image_url && <img src={it.products.image_url} alt="" className="h-full w-full object-contain" />}
                      </div>
                      <p className="min-w-0 flex-1 truncate">{it.products?.name ?? 'Устгагдсан бүтээгдэхүүн'}</p>
                      <span className="text-stone-500">{it.quantity} ширхэг</span>
                    </li>
                  ))}
                </ul>

                <div className="text-sm">
                  <p className="mb-1 text-xs text-stone-500">Хүргэлтийн мэдээлэл</p>
                  <p>{o.address || '-'}</p>
                  <p className="text-stone-500">{o.customer_name}{o.customer_phone && ` · ${o.customer_phone}`}</p>
                </div>
              </section>
            )
          })}
        </div>)}
    </div>
  )
}