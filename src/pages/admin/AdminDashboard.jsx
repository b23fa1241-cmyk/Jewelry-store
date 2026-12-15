import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Area, AreaChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { supabase, money } from '../../lib/supabase'
import { Icon } from '../../components/admin/icons'
import { RANGES, rangeBounds, growth, sum, revenueSeries, topProducts, stageInfo, orderStage, shortMoney, shortId, fmtDateTime, customerName } from '../../lib/adminStats'

const card = 'rounded-2xl border border-amber-100 bg-white/70 p-4 md:p-5'

function Kpi({ icon, label, value, change, hint }) {
  return (
    <div className={card}>
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-amber-100 text-gold"><Icon name={icon} /></span>
        <div className="min-w-0">
          <p className="text-xs text-stone-500">{label}</p>
          <p className="truncate text-xl font-bold text-ink md:text-2xl">{value}</p>
        </div>
      </div>
      <p className="mt-2 text-xs">
        {change == null
          ? <span className="text-stone-400">{hint ?? 'Харьцуулах өгөгдөл алга'}</span>
          : <><span className={change >= 0 ? 'text-green-600' : 'text-red-600'}>{change >= 0 ? '↑' : '↓'} {Math.abs(change)}%</span> <span className="text-stone-400">өмнөх үеэс</span></>}
      </p>
    </div>
  )
}

export default function AdminDashboard() {
  const [range, setRange] = useState('30d')
  const [orders, setOrders] = useState([])
  const [profiles, setProfiles] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const { start, end, prevStart } = useMemo(() => rangeBounds(range), [range])

  useEffect(() => {
    supabase.from('profiles').select('id, first_name, last_name, created_at')
      .then(({ data, error }) => { if (error) setError(error.message); setProfiles(data ?? []) })
  }, [])

  // Сонгосон хугацаа болон өмнөх ижил урттай хугацааны захиалгыг нэг дор татна
  useEffect(() => {
    let cancelled = false
    setLoading(true)
    supabase.rpc('expire_pending_orders').then(() => supabase.from('orders')
      .select('id, total, status, delivery_status, created_at, user_id, customer_name, order_items(quantity, price, products(name, image_url))')
      .gte('created_at', prevStart.toISOString()).order('created_at', { ascending: false }).limit(5000)).then(({ data, error }) => {
        if (cancelled) return
        if (error) setError(error.message)
        setOrders(data ?? []); setLoading(false)
      })
    return () => { cancelled = true }
  }, [prevStart])

  const profileMap = useMemo(() => new Map(profiles.map((p) => [p.id, p])), [profiles])

  const s = useMemo(() => {
    const cur = orders.filter((o) => new Date(o.created_at) >= start)
    const prev = orders.filter((o) => new Date(o.created_at) < start)
    const paidCur = cur.filter((o) => o.status === 'paid')
    const paidPrev = prev.filter((o) => o.status === 'paid')
    const revenue = sum(paidCur, (o) => o.total), prevRevenue = sum(paidPrev, (o) => o.total)
    const avg = paidCur.length ? revenue / paidCur.length : 0
    const prevAvg = paidPrev.length ? prevRevenue / paidPrev.length : 0
    const newUsers = profiles.filter((p) => new Date(p.created_at) >= start).length
    const counts = {}
    cur.forEach((o) => { const st = orderStage(o); counts[st] = (counts[st] ?? 0) + 1 })
    return {
      cur, revenue, avg,
      ordersChange: growth(cur.length, prev.length),
      revenueChange: growth(revenue, prevRevenue),
      avgChange: growth(avg, prevAvg),
      newUsers,
      series: revenueSeries(cur, range, start, end),
      statusData: Object.entries(counts).map(([status, value]) => ({ status, value, ...stageInfo(status) })),
      top: topProducts(paidCur, 5),
    }
  }, [orders, profiles, range, start, end])

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold md:text-3xl">Админы хянах самбар</h1>
        <div className="flex gap-1 rounded-full border border-amber-100 bg-white/70 p-1">
          {Object.entries(RANGES).map(([key, r]) => (
            <button key={key} onClick={() => setRange(key)}
              className={`rounded-full px-3 py-1 text-xs transition ${range === key ? 'bg-gold text-white' : 'text-stone-600 hover:bg-amber-50'}`}>{r.label}</button>
          ))}
        </div>
      </div>

      {error && <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">Алдаа: {error}</p>}

      {/* Үзүүлэлтүүд */}
      <div className="mb-4 grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4">
        <Kpi icon="bag" label="Нийт захиалга" value={s.cur.length.toLocaleString('mn-MN')} change={s.ordersChange} />
        <Kpi icon="money" label="Нийт орлого" value={'₮' + shortMoney(s.revenue)} change={s.revenueChange} />
        <Kpi icon="users" label="Нийт хэрэглэгч" value={profiles.length.toLocaleString('mn-MN')} hint={`+${s.newUsers} шинэ (${RANGES[range].label})`} />
        <Kpi icon="star" label="Дундаж захиалгын дүн" value={money(Math.round(s.avg))} change={s.avgChange} />
      </div>

      {/* Графикууд */}
      <div className="mb-4 grid gap-4 lg:grid-cols-3">
        <section className={`${card} lg:col-span-2`}>
          <h2 className="mb-3 font-semibold">Орлогын динамик</h2>
          {loading ? <p className="py-16 text-center text-stone-500">Ачаалж байна...</p> : (
            <ResponsiveContainer width="100%" height={260}>
              <AreaChart data={s.series} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#c9973f" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#c9973f" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#eadcc6" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#78716c' }} tickLine={false} axisLine={false} minTickGap={28} />
                <YAxis tick={{ fontSize: 11, fill: '#78716c' }} tickLine={false} axisLine={false} width={46} tickFormatter={shortMoney} />
                <Tooltip formatter={(v) => [money(v), 'Орлого']} />
                <Area type="monotone" dataKey="revenue" stroke="#c9973f" strokeWidth={2} fill="url(#rev)" />
              </AreaChart>
            </ResponsiveContainer>)}
        </section>

        <section className={card}>
          <h2 className="mb-3 font-semibold">Захиалгын төлөв</h2>
          {s.cur.length === 0 ? <p className="py-16 text-center text-stone-500">Захиалга байхгүй</p> : (
            <>
              <div className="relative">
                <ResponsiveContainer width="100%" height={190}>
                  <PieChart>
                    <Pie data={s.statusData} dataKey="value" nameKey="label" innerRadius={58} outerRadius={85} paddingAngle={2} stroke="none">
                      {s.statusData.map((d) => <Cell key={d.status} fill={d.color} />)}
                    </Pie>
                    <Tooltip formatter={(v, n) => [v, n]} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-2xl font-bold">{s.cur.length}</span>
                  <span className="text-xs text-stone-500">Нийт захиалга</span>
                </div>
              </div>
              <ul className="mt-2 space-y-2 text-sm">
                {s.statusData.map((d) => (
                  <li key={d.status} className="flex items-center gap-2">
                    <span className="h-3 w-3 rounded-full" style={{ background: d.color }} />
                    <span className="flex-1">{d.label}</span>
                    <span className="font-medium">{Math.round((d.value / s.cur.length) * 100)}%</span>
                  </li>
                ))}
              </ul>
            </>)}
        </section>
      </div>

      {/* Хүснэгтүүд */}
      <div className="grid gap-4 lg:grid-cols-5">
        <section className={`${card} lg:col-span-2`}>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-semibold">Хамгийн их борлуулалттай</h2>
            <Link to="/admin/products" className="text-xs text-gold hover:underline">Бүгдийг харах →</Link>
          </div>
          {s.top.length === 0 ? <p className="py-8 text-center text-sm text-stone-500">Төлөгдсөн захиалга алга</p> : (
            <ol className="space-y-3">
              {s.top.map((p, i) => (
                <li key={p.name} className="flex items-center gap-3">
                  <span className="w-4 text-sm text-stone-500">{i + 1}</span>
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-stone-50">
                    {p.image_url && <img src={p.image_url} alt="" className="h-full w-full object-contain" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{p.name}</p>
                    <p className="text-xs text-stone-500">{p.qty} ширхэг</p>
                  </div>
                  <span className="text-sm font-semibold">{money(p.revenue)}</span>
                </li>
              ))}
            </ol>)}
        </section>

        <section className={`${card} lg:col-span-3`}>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-semibold">Сүүлийн захиалгууд</h2>
            <Link to="/admin/orders" className="text-xs text-gold hover:underline">Бүгдийг харах →</Link>
          </div>
          {s.cur.length === 0 ? <p className="py-8 text-center text-sm text-stone-500">Энэ хугацаанд захиалга алга</p> : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[460px] text-left text-sm">
                <thead className="text-xs text-stone-500"><tr><th className="pb-2 font-normal">№</th><th className="pb-2 font-normal">Хэрэглэгч</th><th className="pb-2 font-normal">Дүн</th><th className="pb-2 font-normal">Огноо</th><th className="pb-2 font-normal">Төлөв</th></tr></thead>
                <tbody>
                  {s.cur.slice(0, 6).map((o) => (
                    <tr key={o.id} className="border-t border-amber-100">
                      <td className="py-2 font-medium">{shortId(o.id)}</td>
                      <td className="py-2">{customerName(o, profileMap)}</td>
                      <td className="py-2">{money(o.total)}</td>
                      <td className="py-2 text-stone-500">{fmtDateTime(o.created_at)}</td>
                      <td className="py-2"><span className={`rounded-full px-2.5 py-0.5 text-xs ${stageInfo(orderStage(o)).badge}`}>{stageInfo(orderStage(o)).label}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>)}
        </section>
      </div>
    </>
  )
}