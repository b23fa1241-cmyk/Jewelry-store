import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'

export default function Navbar() {
  const { session, isAdmin, signOut } = useAuth()
  const { count } = useCart()
  const { pathname } = useLocation()
  const nav = useNavigate()
  const inAdmin = isAdmin && pathname.startsWith('/admin')   // админы хэсэгт байгаа эсэх
  const link = ({ isActive }) =>
    `border-b-2 py-1 ${isActive ? 'border-gold font-medium text-gold' : 'border-transparent hover:text-gold'}`
  const logout = async () => { await signOut(); nav('/') }

  return (
    <header className="sticky top-0 z-30 border-b border-amber-100 bg-cream/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-8 gap-y-0 px-4 py-2 text-sm md:py-3">
        <Link to={inAdmin ? '/admin' : '/'} aria-label="Lumière нүүр хуудас">
          <img src="/images/lumiere-logo.png" alt="Lumière" className="h-7 w-auto md:h-8" />
        </Link>

        {inAdmin ? (
          <>
            <span className="font-medium text-stone-600">Админ самбар</span>
            <div className="ml-auto flex gap-2">
              <Link to="/" className="btn-line bg-white/70 px-4 py-1.5">Сайт харах</Link>
              <button className="btn-line bg-white/70 px-4 py-1.5" onClick={logout}>Гарах</button>
            </div>
          </>
        ) : (
          <>
            {/* Утсан дээр тусдаа мөрөнд хэвтээ гүйлгэгдэнэ, компьютер дээр лого хажууд */}
            <nav className="order-last flex w-full gap-5 overflow-x-auto whitespace-nowrap pt-1 md:order-0 md:w-auto md:overflow-visible md:pt-0">
              <NavLink to="/products" className={link}>Бүтээгдэхүүн</NavLink>
              <NavLink to="/quiz" className={link}>Өөрийн хэв маяг</NavLink>
              <NavLink to="/builder" className={link}>Хослол бүтээх</NavLink>
              {session && <NavLink to="/my-sets" className={link}>Миний хослол</NavLink>}
              {session && <NavLink to="/cart" className={link}>Сагс{count > 0 && ` (${count})`}</NavLink>}
              {session && <NavLink to="/orders" className={link}>Миний захиалга</NavLink>}
              {session && <NavLink to="/profile" className={link}>Профайл</NavLink>}
              {isAdmin && <NavLink to="/admin" className={link}>Админ</NavLink>}
            </nav>

            <div className="ml-auto flex gap-2">
              {session
                ? <button className="btn-line bg-white/70 px-4 py-1.5" onClick={logout}>Гарах</button>
                : <><Link to="/login" className="btn-line bg-white/70 px-4 py-1.5">Нэвтрэх</Link><Link to="/register" className="btn-gold px-4 py-1.5">Бүртгүүлэх</Link></>}
            </div>
          </>
        )}
      </div>
    </header>
  )
}