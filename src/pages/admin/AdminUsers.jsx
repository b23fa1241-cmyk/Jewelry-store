import { useEffect, useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { supabase, money } from '../../lib/supabase'
import { sum, signupSeries, fmtDate } from '../../lib/adminStats'

export default function AdminUsers() {
  const [profiles, setProfiles] = useState([])
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [q, setQ] = useState('')

  useEffect(() => {
    Promise.all([
      supabase.from('profiles').select('id, first_name, last_name, phone, role, created_at').order('created_at', { ascending: false }),
      supabase.from('orders').select('user_id, total, status').limit(5000),
    ]).then(([p, o]) => {
      if (p.error) setError(p.error.message)
      setProfiles(p.data ?? []); setOrders(o.data ?? []); setLoading(false)
    })
  }, [])

  // Хэрэглэгч бүрийн захиалгын тоо болон нийт худалдан авалт (төлөгдсөн захиалгаар)
  const stats = useMemo(() => {
    const m = new Map()
    for (const o of orders) {
      const r = m.get(o.user_id) ?? { count: 0, paid: [] }
      r.count += 1
      if (o.status === 'paid') r.paid.push(o)
      m.set(o.user_id, r)
    }
    return m
  }, [orders])

  const monthAgo = Date.now() - 30 * 86400000
  const newUsers = profiles.filter((p) => new Date(p.created_at).getTime() >= monthAgo).length
  const series = useMemo(() => signupSeries(profiles, 30), [profiles])
  const rows = useMemo(() => {
    const term = q.trim().toLowerCase()
    return profiles.filter((p) => !term || `${p.last_name ?? ''} ${p.first_name ?? ''} ${p.phone ?? ''}`.toLowerCase().includes(term))
  }, [profiles, q])

  return (
    <>
      <h1 className="mb-5 text-2xl font-bold md:text-3xl">Хэрэглэгчид</h1>
      {error && <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">Алдаа: {error}</p>}

      <div className="mb-4 grid gap-4 lg:grid-cols-3">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-1">
          <div className="rounded-2xl border border-amber-100 bg-white/70 p-4"><p className="text-xs text-stone-500">Нийт хэрэглэгч</p><p className="text-2xl font-bold">{profiles.length}</p></div>
          <div className="rounded-2xl border border-amber-100 bg-white/70 p-4"><p className="text-xs text-stone-500">Сүүлийн 30 хоногт шинэ</p><p className="text-2xl font-bold">+{newUsers}</p></div>
        </div>
        <section className="rounded-2xl border border-amber-100 bg-white/70 p-4 lg:col-span-2">
          <h2 className="mb-3 font-semibold">Шинэ хэрэглэгч (30 хоног)</h2>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={series} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#eadcc6" vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#78716c' }} tickLine={false} axisLine={false} minTickGap={28} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#78716c' }} tickLine={false} axisLine={false} />
              <Tooltip formatter={(v) => [v, 'Шинэ хэрэглэгч']} />
              <Bar dataKey="count" fill="#c9973f" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </section>
      </div>

      <input className="input mb-4 max-w-sm" placeholder="Нэр, утсаар хайх..." value={q} onChange={(e) => setQ(e.target.value)} />

      {loading ? <p className="py-20 text-center text-stone-500">Ачаалж байна...</p>
        : rows.length === 0 ? <p className="py-20 text-center text-stone-500">Хэрэглэгч олдсонгүй.</p>
        : (
          <div className="overflow-x-auto rounded-2xl border border-amber-100 bg-white/70">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="bg-amber-50/70 text-xs text-stone-500">
                <tr><th className="p-3 font-normal">Овог, нэр</th><th className="p-3 font-normal">Утас</th><th className="p-3 font-normal">Эрх</th><th className="p-3 font-normal">Бүртгүүлсэн</th><th className="p-3 font-normal">Захиалга</th><th className="p-3 font-normal">Нийт худалдан авалт</th></tr>
              </thead>
              <tbody>
                {rows.map((p) => {
                  const st = stats.get(p.id)
                  return (
                    <tr key={p.id} className="border-t border-amber-100">
                      <td className="p-3 font-medium">{`${p.last_name ?? ''} ${p.first_name ?? ''}`.trim() || '-'}</td>
                      <td className="p-3">{p.phone || '-'}</td>
                      <td className="p-3"><span className={`rounded-full px-2.5 py-0.5 text-xs ${p.role === 'admin' ? 'bg-amber-100 text-gold' : 'bg-stone-100 text-stone-600'}`}>{p.role === 'admin' ? 'Админ' : 'Хэрэглэгч'}</span></td>
                      <td className="p-3 text-stone-500">{fmtDate(p.created_at)}</td>
                      <td className="p-3">{st?.count ?? 0}</td>
                      <td className="p-3">{money(sum(st?.paid ?? [], (o) => o.total))}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>)}
    </>
  )
}