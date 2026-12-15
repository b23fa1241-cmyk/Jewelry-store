import { Fragment, useCallback, useEffect, useMemo, useState } from 'react'
import { supabase, money } from '../../lib/supabase'
import { useToast } from '../../components/Toast'
import { STAGE, orderStage, stageInfo, shortId, fmtDateTime, customerName } from '../../lib/adminStats'

export default function AdminOrders() {
  const toast = useToast()
  const [orders, setOrders] = useState([])
  const [profiles, setProfiles] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [stage, setStage] = useState('')
  const [q, setQ] = useState('')
  const [openId, setOpenId] = useState(null)
  const [busyId, setBusyId] = useState(null)

  const load = useCallback(async () => {
    await supabase.rpc('expire_pending_orders')   // 10 минутын дотор төлөгдөөгүйг цуцална
    const [o, p] = await Promise.all([
      supabase.from('orders')
        .select('id, total, status, delivery_status, created_at, paid_at, shipped_at, delivered_at, cancelled_at, user_id, customer_name, customer_phone, address, order_items(quantity, price, products(name, image_url))')
        .order('created_at', { ascending: false }).limit(500),
      supabase.from('profiles').select('id, first_name, last_name, phone'),
    ])
    if (o.error) setError(o.error.message)
    setOrders(o.data ?? []); setProfiles(p.data ?? []); setLoading(false)
  }, [])
  useEffect(() => { load() }, [load])

  const profileMap = useMemo(() => new Map(profiles.map((p) => [p.id, p])), [profiles])
  const phoneOf = useCallback((o) => o.customer_phone ?? profileMap.get(o.user_id)?.phone ?? '-', [profileMap])

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase()
    return orders.filter((o) => {
      if (stage && orderStage(o) !== stage) return false
      if (!term) return true
      return [shortId(o.id), customerName(o, profileMap), phoneOf(o)].some((v) => String(v).toLowerCase().includes(term))
    })
  }, [orders, stage, q, profileMap, phoneOf])

  // Хүргэлтийн төлөвийг өөрчилнө (серверийн admin_set_delivery функцээр, зөвхөн админ)
  const setDelivery = async (id, status) => {
    setBusyId(id)
    const { error } = await supabase.rpc('admin_set_delivery', { p_order: id, p_status: status })
    setBusyId(null)
    toast(error ? error.message : 'Хүргэлтийн төлөв шинэчлэгдлээ', error ? 'error' : 'ok')
    if (!error) load()
  }

  // Захиалгын дэлгэрэнгүй: зүүн талд мэдээлэл, баруун талд хүргэлт
  const renderDetail = (o) => {
    const st = orderStage(o)
    const info = stageInfo(st)
    const fields = [
      ['Хүлээн авагч', customerName(o, profileMap)],
      ['Утас', phoneOf(o)],
      ['Хүргэлтийн хаяг', o.address || '-'],
    ]
    const times = [
      ['Захиалсан', o.created_at],
      ['Төлбөр төлсөн', o.paid_at],
      ['Хүргэлтэнд гарсан', o.shipped_at],
      ['Хүргэгдсэн', o.delivered_at],
      ['Цуцлагдсан', o.cancelled_at],
    ].filter(([, t]) => t)
    const busy = busyId === o.id

    return (
      <div className="grid items-start gap-4 text-sm lg:grid-cols-[1fr_240px]">
        <section className="rounded-xl border border-amber-100 bg-white p-4">
          <h2 className="mb-3 font-semibold">Захиалгын мэдээлэл</h2>
          <dl className="grid grid-cols-[130px_1fr] gap-x-3 gap-y-1.5">
            {fields.map(([label, value]) => (
              <Fragment key={label}>
                <dt className="text-stone-500">{label}</dt>
                <dd>{value}</dd>
              </Fragment>
            ))}
            {times.map(([label, t]) => (
              <Fragment key={label}>
                <dt className="text-stone-500">{label}</dt>
                <dd>{fmtDateTime(t)}</dd>
              </Fragment>
            ))}
          </dl>

          <ul className="mt-4 space-y-2 border-t border-amber-100 pt-3">
            {(o.order_items ?? []).map((it, i) => (
              <li key={i} className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-stone-50">
                  {it.products?.image_url && <img src={it.products.image_url} alt="" className="h-full w-full object-contain" />}
                </div>
                <span className="min-w-0 flex-1">{it.products?.name ?? 'Устгагдсан бүтээгдэхүүн'}</span>
                <span className="text-stone-500">{it.quantity} × {money(it.price)}</span>
                <span className="w-24 text-right font-medium">{money(it.quantity * it.price)}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 flex justify-between border-t border-amber-100 pt-3 font-semibold">
            <span>Нийт дүн</span><span>{money(o.total)}</span>
          </p>
        </section>

        <section className="rounded-xl border border-amber-100 bg-white p-4">
          <h2 className="mb-3 font-semibold">Хүргэлт</h2>
          <p className="mb-3"><span className={`rounded-full px-2.5 py-0.5 text-xs ${info.badge}`}>{info.label}</span></p>

          {st === 'processing' && <button className="btn-gold w-full" disabled={busy} onClick={() => setDelivery(o.id, 'shipping')}>Хүргэлтэнд гаргах</button>}
{st === 'shipping' && <button className="btn-gold w-full" disabled={busy} onClick={() => setDelivery(o.id, 'delivered')}>Хүргэгдсэн төлөвт шилжүүлэх</button>}
{st === 'delivered' && <p className="text-green-700">Хүргэлт дууссан.</p>}
{st === 'pending' && <p className="text-stone-500">Төлбөр төлөгдсөний дараа хүргэлтэнд гаргана.</p>}
{st === 'cancelled' && <p className="text-stone-500">Төлбөр төлөгдөөгүй тул цуцлагдсан.</p>}
        </section>
      </div>
    )
  }

  return (
    <>
      <h1 className="mb-1 text-2xl font-bold md:text-3xl">Захиалга</h1>
      <p className="mb-5 text-sm text-stone-500">Нийт {orders.length} захиалга. Мөр дээр дарж дэлгэрэнгүйг харна.</p>

      <div className="mb-4 grid gap-3 sm:grid-cols-[1fr_220px]">
        <input className="input" placeholder="Захиалгын дугаар, нэр, утсаар хайх..." value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="input" value={stage} onChange={(e) => setStage(e.target.value)}>
          <option value="">Бүх төлөв</option>
          {Object.entries(STAGE).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
      </div>

      {error && <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">Алдаа: {error}</p>}
      {loading ? <p className="py-20 text-center text-stone-500">Ачаалж байна...</p>
        : rows.length === 0 ? <p className="py-20 text-center text-stone-500">Захиалга олдсонгүй.</p>
        : (
          <div className="overflow-x-auto rounded-2xl border border-amber-100 bg-white/70">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="bg-amber-50/70 text-xs text-stone-500">
                <tr><th className="p-3 font-normal">№</th><th className="p-3 font-normal">Хэрэглэгч</th><th className="p-3 font-normal">Утас</th><th className="p-3 font-normal">Дүн</th><th className="p-3 font-normal">Огноо</th><th className="p-3 font-normal">Төлөв</th></tr>
              </thead>
              <tbody>
                {rows.map((o) => {
                  const info = stageInfo(orderStage(o))
                  const open = openId === o.id
                  return (
                    <Fragment key={o.id}>
                      <tr className={`cursor-pointer border-t border-amber-100 hover:bg-amber-50/50 ${open ? 'bg-amber-50' : ''}`} onClick={() => setOpenId(open ? null : o.id)}>
                        <td className="p-3 font-medium">{shortId(o.id)}</td>
                        <td className="p-3">{customerName(o, profileMap)}</td>
                        <td className="p-3">{phoneOf(o)}</td>
                        <td className="p-3">{money(o.total)}</td>
                        <td className="p-3 text-stone-500">{fmtDateTime(o.created_at)}</td>
                        <td className="p-3"><span className={`rounded-full px-2.5 py-0.5 text-xs ${info.badge}`}>{info.label}</span></td>
                      </tr>
                      {open && (
                        <tr className="bg-amber-50/40">
                          <td colSpan={6} className="p-4">{renderDetail(o)}</td>
                        </tr>)}
                    </Fragment>
                  )
                })}
              </tbody>
            </table>
          </div>)}
    </>
  )
}