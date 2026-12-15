import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { Icon } from './icons'

const ITEMS = [
  { to: '/admin', end: true, label: 'Dashboard', icon: 'dashboard' },
  { to: '/admin/orders', label: 'Захиалга', icon: 'orders', badge: true },
  { to: '/admin/products', label: 'Бүтээгдэхүүн', icon: 'products' },
  { to: '/admin/quiz', label: 'Асуулт', icon: 'quiz' },
  { to: '/admin/users', label: 'Хэрэглэгчид', icon: 'users' },
]

export default function AdminLayout() {
  const [pending, setPending] = useState(0)
  const { pathname } = useLocation()

  // Хүлээгдэж буй захиалгын тоо (цэс солигдох бүрт шинэчилнэ)
  useEffect(() => {
    supabase.from('orders').select('id', { count: 'exact', head: true }).eq('status', 'pending')
      .then(({ count }) => setPending(count ?? 0))
  }, [pathname])

  return (
    <div className="md:grid md:grid-cols-[13rem_minmax(0,1fr)] md:gap-6">
      <aside className="mb-5 md:sticky md:top-24 md:mb-0 md:self-start">
        <nav className="flex gap-2 overflow-x-auto whitespace-nowrap pb-1 md:flex-col md:gap-1 md:rounded-2xl md:border md:border-amber-100 md:bg-white/60 md:p-3">
          {ITEMS.map((it) => (
            <NavLink key={it.to} to={it.to} end={it.end}
              className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition ${isActive ? 'bg-amber-100 font-medium text-gold' : 'text-stone-600 hover:bg-amber-50'}`}>
              <Icon name={it.icon} />
              <span className="flex-1">{it.label}</span>
              {it.badge && pending > 0 && <span className="rounded-full bg-gold px-2 py-0.5 text-[11px] font-medium text-white">{pending}</span>}
            </NavLink>
          ))}
        </nav>
      </aside>
      <div className="min-w-0"><Outlet /></div>
    </div>
  )
}