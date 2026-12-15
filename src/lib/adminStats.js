// Админ самбарын статистикийн туслах функцүүд (бүх тооцоо frontend дээр хийгдэнэ)

export const RANGES = {
  '7d': { days: 7, label: '7 хоног' },
  '30d': { days: 30, label: '1 сар' },
  '90d': { days: 90, label: '3 сар' },
  '1y': { days: 365, label: '1 жил' },
}

export const STATUS = {
    pending: { label: 'Төлбөр хүлээгдэж байгаа', color: '#e3cb9a', badge: 'bg-amber-50 text-amber-700' },
  processing: { label: 'Төлбөр баталгаажсан', userLabel: 'Захиалгыг бэлтгэж байна', color: '#d9b36a', badge: 'bg-orange-50 text-orange-700' },
  cancelled: { label: 'Цуцлагдсан', color: '#8a6d4b', badge: 'bg-stone-100 text-stone-600' },
}
export const statusInfo = (s) => STATUS[s] ?? { label: s, color: '#a8a29e', badge: 'bg-stone-100 text-stone-600' }

export const sum = (list, get) => list.reduce((s, x) => s + Number(get(x) || 0), 0)

export const shortMoney = (n) => {
  n = Number(n || 0)
  if (n >= 1e9) return (n / 1e9).toFixed(1).replace(/\.0$/, '') + 'B'
  if (n >= 1e6) return (n / 1e6).toFixed(1).replace(/\.0$/, '') + 'M'
  if (n >= 1e3) return (n / 1e3).toFixed(1).replace(/\.0$/, '') + 'K'
  return String(Math.round(n))
}

const p2 = (x) => String(x).padStart(2, '0')
export const fmtDateTime = (iso) => { const d = new Date(iso); return `${d.getFullYear()}.${p2(d.getMonth() + 1)}.${p2(d.getDate())} ${p2(d.getHours())}:${p2(d.getMinutes())}` }
export const fmtDate = (iso) => { const d = new Date(iso); return `${d.getFullYear()}.${p2(d.getMonth() + 1)}.${p2(d.getDate())}` }
export const shortId = (id) => '#' + String(id).slice(0, 6).toUpperCase()

// Сонгосон хугацаа болон өмнөх ижил урттай хугацааны хил
export function rangeBounds(key) {
  const ms = RANGES[key].days * 86400000
  const end = new Date()
  const start = new Date(end.getTime() - ms)
  const prevStart = new Date(start.getTime() - ms)
  return { start, end, prevStart }
}

// Өмнөх үеэс хэд хувиар өссөн/буурсан. Өмнөх утга 0 бол харьцуулахгүй (null)
export const growth = (cur, prev) => (prev ? Math.round(((cur - prev) / prev) * 100) : null)

const bucketKey = (d, monthly) => (monthly ? `${d.getFullYear()}.${p2(d.getMonth() + 1)}` : `${p2(d.getMonth() + 1)}.${p2(d.getDate())}`)

// Орлогын динамик: төлөгдсөн захиалгыг өдрөөр (1 жилд сараар) бүлэглэнэ, хоосон өдрийг 0-ээр бөглөнө
export function revenueSeries(orders, rangeKey, start, end) {
  const monthly = rangeKey === '1y'
  const map = new Map()
  const d = new Date(start)
  d.setHours(0, 0, 0, 0)
  if (monthly) d.setDate(1)
  while (d <= end) {
    map.set(bucketKey(d, monthly), 0)
    if (monthly) d.setMonth(d.getMonth() + 1); else d.setDate(d.getDate() + 1)
  }
  for (const o of orders) {
    if (o.status !== 'paid') continue
    const k = bucketKey(new Date(o.created_at), monthly)
    if (map.has(k)) map.set(k, map.get(k) + Number(o.total))
  }
  return [...map].map(([label, revenue]) => ({ label, revenue }))
}

// Шинэ хэрэглэгч: сүүлийн N хоногийн өдөр тутмын бүртгэл
export function signupSeries(profiles, days = 30) {
  const map = new Map()
  const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - days + 1)
  for (let i = 0; i < days; i++) { map.set(bucketKey(d, false), 0); d.setDate(d.getDate() + 1) }
  for (const p of profiles) {
    const k = bucketKey(new Date(p.created_at), false)
    if (map.has(k)) map.set(k, map.get(k) + 1)
  }
  return [...map].map(([label, count]) => ({ label, count }))
}

// Хамгийн их борлуулалттай бүтээгдэхүүн (төлөгдсөн захиалгын мөрүүдээс)
export function topProducts(paidOrders, limit = 5) {
  const map = new Map()
  for (const o of paidOrders) {
    for (const it of o.order_items ?? []) {
      const name = it.products?.name ?? 'Устгагдсан бүтээгдэхүүн'
      const row = map.get(name) ?? { name, image_url: it.products?.image_url, qty: 0, revenue: 0 }
      row.qty += it.quantity
      row.revenue += it.quantity * Number(it.price)
      map.set(name, row)
    }
  }
  return [...map.values()].sort((a, b) => b.revenue - a.revenue).slice(0, limit)
}

export function customerName(order, profileMap) {
  if (order.customer_name) return order.customer_name
  const p = profileMap.get(order.user_id)
  return p ? `${p.last_name ?? ''} ${p.first_name ?? ''}`.trim() || '-' : '-'
}

// Захиалгын нэгдсэн шат: төлбөр (status) + хүргэлт (delivery_status)
export const STAGE = {
  pending: { label: 'Төлбөр хүлээгдэж байгаа', color: '#e3cb9a', badge: 'bg-amber-50 text-amber-700' },
  processing: { label: 'Төлбөр баталгаажсан', userLabel: 'Захиалгыг бэлтгэж байна', color: '#d9b36a', badge: 'bg-orange-50 text-orange-700' },
  shipping: { label: 'Хүргэлтэнд гарсан', color: '#c9973f', badge: 'bg-blue-50 text-blue-700' },
  delivered: { label: 'Хүргэгдсэн', color: '#8f6f2c', badge: 'bg-green-50 text-green-700' },
  cancelled: { label: 'Цуцлагдсан', color: '#a8a29e', badge: 'bg-stone-100 text-stone-600' },
}
export const orderStage = (o) => (o.status === 'paid' ? o.delivery_status || 'processing' : o.status)
export const stageInfo = (s) => STAGE[s] ?? { label: s, color: '#a8a29e', badge: 'bg-stone-100 text-stone-600' }