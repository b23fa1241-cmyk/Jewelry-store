import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase, money } from '../lib/supabase'

const ORDER = ['ring', 'necklace', 'earrings', 'bracelet'] // бөгж, зүүлт, ээмэг, бугуйвч

// Гарчгийн serif фонт (index.css-д Cormorant Garamond холбогдсон бол тэр, үгүй бол Georgia)
const DISPLAY = { fontFamily: '"Cormorant Garamond", Georgia, "Times New Roman", serif' }

// Зургийн зах зөөлрөн арилах (мэдрэгдэхгүйгээр дэвсгэртэй нийлнэ)
const FADE_X = '[mask-image:linear-gradient(to_right,transparent,black_28%)] [-webkit-mask-image:linear-gradient(to_right,transparent,black_28%)]'
const FADE_Y = '[mask-image:linear-gradient(to_bottom,transparent,black_22%)] [-webkit-mask-image:linear-gradient(to_bottom,transparent,black_22%)]'

export default function Home() {
  const [products, setProducts] = useState([])
  const [cats, setCats] = useState([])

  useEffect(() => {
    Promise.all([
      supabase.from('products').select('*, categories(name, slug)').eq('is_active', true).order('created_at', { ascending: false }).limit(80),
      supabase.from('categories').select('*'),
    ]).then(([p, c]) => { setProducts(p.data ?? []); setCats(c.data ?? []) })
  }, [])

  // Ангилал бүрийн хавтанд тухайн ангиллын бүтээгдэхүүний зургийг харуулна
  const sortedCats = [...cats].sort((a, b) => {
    const ia = ORDER.indexOf(a.slug), ib = ORDER.indexOf(b.slug)
    return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib)
  }).slice(0, 4)
  const catImage = (c) => products.find((p) => p.category_id === c.id)?.image_url
  const featured = products.slice(0, 4)

  return (
    <div className="space-y-12">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-3xl border border-amber-100 bg-gradient-to-br from-[#fdf3e6] via-[#f8e9d6] to-[#f3e0c6]">
        <img src="/images/lumiere-hero.png" alt="" aria-hidden="true"
          className={`absolute right-0 top-0 hidden h-full w-[62%] object-cover object-center md:block ${FADE_X}`} />
        <div className="relative flex flex-col justify-center px-6 py-8 md:min-h-[26rem] md:w-[54%] md:px-14 md:py-14">
          <div className="mb-5 flex items-center gap-3">
            <span className="hidden h-px w-8 bg-amber-300 md:block" />
            <span className="rounded-full border border-amber-200 bg-white/70 px-4 py-1.5 text-[11px] font-medium tracking-[0.2em] text-stone-600">LUMIÈRE JEWELRY</span>
            <span className="hidden h-px w-8 bg-amber-300 md:block" />
          </div>
          <h1 style={DISPLAY} className="mb-4 text-5xl font-semibold leading-[1.05] text-[#2b1d14] md:text-7xl">
            Таны хэв маяг.<br /><span className="italic text-gold">Таны гоёл.</span>
          </h1>
          <p className="mb-7 max-w-md text-stone-600">Танд тохирох гоёл чимэглэлийг олж, өөрийн онцгой хослолыг бүтээгээрэй.</p>
          <div className="flex flex-wrap gap-3">
            <Link to="/products" className="btn-gold px-6 py-3 text-base">Бүтээгдэхүүн үзэх →</Link>
            <Link to="/builder" className="btn-line bg-white/60 px-6 py-3 text-base">Хослолоо бүтээх</Link>
          </div>
        </div>
        <img src="/images/lumiere-hero.png" alt="Алмазан бөгж" className={`block w-full md:hidden ${FADE_Y}`} />
      </section>

      {/* Ангилал */}
      <section>
        <h2 className="mb-5 text-xl font-bold md:text-2xl">Өөрийн гоёлыг сонгоорой</h2>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {sortedCats.map((c) => (
            <Link key={c.id} to={`/products?category=${c.id}`}
              className="group rounded-2xl border border-stone-200 bg-white p-3 text-center transition hover:border-gold hover:shadow-md">
              <div className="flex aspect-square items-center justify-center overflow-hidden rounded-xl bg-stone-50">
                {catImage(c) && <img src={catImage(c)} alt={c.name} className="h-full w-full object-contain p-3 transition group-hover:scale-105" />}
              </div>
              <p className="mt-3 text-sm font-medium">{c.name}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Онцлох бүтээгдэхүүн */}
      <section>
        <div className="mb-5 flex items-end justify-between gap-4">
          <h2 className="text-xl font-bold md:text-2xl">Онцлох бүтээгдэхүүн</h2>
          <Link to="/products" className="text-sm font-medium text-gold hover:underline">Бүгдийг үзэх →</Link>
        </div>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {featured.map((p) => (
            <Link key={p.id} to="/products" className="overflow-hidden rounded-2xl border border-stone-200 bg-white transition hover:shadow-md">
              <div className="flex aspect-square items-center justify-center bg-white">
                <img src={p.image_url} alt={p.name} className="h-full w-full object-contain p-4" loading="lazy" />
              </div>
              <div className="border-t border-stone-100 p-3">
                <p className="truncate text-sm font-medium">{p.name}</p>
                <p className="text-sm font-semibold text-gold">{money(p.price)}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Танд тохирох гоёлыг олоорой */}
      <section className="relative overflow-hidden rounded-3xl border border-amber-100 bg-gradient-to-r from-[#fdf3e6] to-[#f6e4cd]">
        <img src="/images/lumiere-style-finder.png" alt="" aria-hidden="true"
          className={`absolute right-0 top-0 hidden h-full w-[62%] object-cover object-bottom md:block ${FADE_X}`} />
        <div className="relative px-6 py-8 md:w-1/2 md:px-14 md:py-12">
          <span aria-hidden="true" className="absolute left-5 top-9 hidden select-none text-xl text-gold md:left-6 md:top-[3.35rem] md:block">✦</span>
          <h2 style={DISPLAY} className="mb-3 text-3xl font-semibold text-[#2b1d14] md:text-4xl">Өөрийн хэв маягаа олоорой</h2>
          <p className="mb-6 max-w-sm text-stone-600">Хэдхэн асуултад хариулаад өөрийн хэв маягт тохирсон бүтээгдэхүүнийг сонгоорой.</p>
          <Link to="/quiz" className="btn bg-[#3d2616] px-6 py-3 text-base text-white hover:opacity-90">Өөрийн хэв маягийг олох →</Link>
        </div>
        <img src="/images/lumiere-style-finder.png" alt="Хос бөгж" className={`block w-full md:hidden ${FADE_Y}`} />
      </section>

    </div>
  )
}