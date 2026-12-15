import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Footer() {
  const { session } = useAuth()
  const year = new Date().getFullYear()
  const link = 'text-stone-600 transition hover:text-gold'

  return (
    <footer className="mt-10 border-t border-amber-200/70 bg-[#f6efe3] text-stone-700">
      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-6 text-xs sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Link to="/" className="font-serif text-lg font-bold tracking-wide text-stone-900">Lumière</Link>
          <p className="mt-2 max-w-xs text-xs leading-relaxed text-stone-600">
            Таны хэв маяг, сонирхолд тохирсон үнэт эдлэлийг санал болгодог онлайн дэлгүүр.
          </p>
        </div>

        <div>
          <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-widest text-gold">Дэлгүүр</h3>
          <ul className="space-y-1 text-xs">
            <li><Link to="/products" className={link}>Бүтээгдэхүүн</Link></li>
            <li><Link to="/quiz" className={link}>Өөрийн хэв маяг</Link></li>
            <li><Link to="/builder" className={link}>Хослол бүтээх</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-widest text-gold">Миний хэсэг</h3>
          <ul className="space-y-1 text-xs">
            {session ? (
              <>
                <li><Link to="/profile" className={link}>Профайл</Link></li>
                <li><Link to="/my-sets" className={link}>Миний хослол</Link></li>
                <li><Link to="/cart" className={link}>Сагс</Link></li>
              </>
            ) : (
              <>
                <li><Link to="/login" className={link}>Нэвтрэх</Link></li>
                <li><Link to="/register" className={link}>Бүртгүүлэх</Link></li>
              </>
            )}
          </ul>
        </div>

        <div>
          <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-widest text-gold">Холбоо барих</h3>
          <ul className="space-y-1 text-xs text-stone-600">
            <li>Улаанбаатар хот</li>
            <li>Утас: 7700-0000</li>
            <li>info@lumiere.mn</li>
          </ul>
        </div>
      </div>

      <div className="border-t border-amber-200/70">
        <p className="mx-auto max-w-6xl px-4 py-3 text-center text-[11px] text-stone-500">
          © {year} Lumière Jewelry. Бүх эрх хуулиар хамгаалагдсан.
        </p>
      </div>
    </footer>
  )
}
