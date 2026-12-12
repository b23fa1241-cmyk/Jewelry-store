import { useCallback, useEffect, useRef, useState } from "react"
import { createInvoice, checkOrderStatus } from "../lib/botxon"
import { QRCodeSVG } from "qrcode.react"

const isMobile = () =>
  typeof navigator !== "undefined" && /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)

const secondsLeft = (iso) => Math.max(0, Math.floor((new Date(iso).getTime() - Date.now()) / 1000))
const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`

export default function PaymentBox({ orderId, onPaid }) {
  const [invoice, setInvoice] = useState(null)
  const [state, setState] = useState("loading") // loading | active | expired | paid | error
  const [error, setError] = useState("")
  const [left, setLeft] = useState(0)
  const mobile = isMobile()
  const started = useRef(false)
  const onPaidRef = useRef(onPaid)
  onPaidRef.current = onPaid

  const create = useCallback(async () => {
    setState("loading")
    setError("")
    try {
      const inv = await createInvoice(orderId)
      setInvoice(inv)
      setLeft(secondsLeft(inv.expiresAt))
      setState("active")
    } catch (e) {
      setError(e.message || "Алдаа гарлаа")
      setState("error")
    }
  }, [orderId])

  useEffect(() => {
    if (started.current) return
    started.current = true
    create()
  }, [create])

  const poll = useCallback(async () => {
    try {
      const s = await checkOrderStatus(orderId)
      if (s === "paid") {
        setState("paid")
        onPaidRef.current && onPaidRef.current()
      } else if (s === "expired") {
        setState("expired")
      }
    } catch {}
  }, [orderId])

  // Төлбөр шалгах: 4 секунд тутам
  useEffect(() => {
    if (state !== "active") return
    const t = setInterval(poll, 4000)
    return () => clearInterval(t)
  }, [state, poll])

  // Хугацаа тоолох: секунд тутам
  useEffect(() => {
    if (state !== "active" || !invoice) return
    const t = setInterval(() => {
      const s = secondsLeft(invoice.expiresAt)
      setLeft(s)
      if (s <= 0) poll() // сүүлчийн удаа шалгана
    }, 1000)
    return () => clearInterval(t)
  }, [state, invoice, poll])

  if (state === "loading")
    return (
      <div className="flex items-center justify-center gap-3 py-8 text-stone-500">
        <span className="h-5 w-5 animate-spin rounded-full border-2 border-stone-300 border-t-stone-700" />
        Нэхэмжлэл үүсгэж байна...
      </div>
    )

  if (state === "error")
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        <p className="mb-3">Нэхэмжлэл үүсгэж чадсангүй. {error}</p>
        <button className="btn-dark" onClick={create}>Дахин оролдох</button>
      </div>
    )

  if (state === "paid")
    return (
      <div className="rounded-2xl border border-green-200 bg-green-50 p-6 text-center">
        <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-green-500 text-3xl text-white">✓</div>
        <p className="text-lg font-semibold text-green-800">Төлбөр амжилттай төлөгдлөө</p>
      </div>
    )

  if (state === "expired")
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-center">
        <p className="mb-1 text-lg font-semibold text-amber-800">Төлбөрийн хугацаа дууслаа</p>
        <p className="mb-4 text-sm text-amber-700">
          Энэ QR кодоор төлөх боломжгүй боллоо. Шинэ QR үүсгээд төлнө үү.
          Хэрэв аль хэдийн төлсөн бол хуудсаа хаахгүй, хэдэн секунд хүлээнэ үү.
        </p>
        <button className="btn-dark" onClick={create}>Шинэ QR үүсгэх</button>
      </div>
    )

  const urgent = left <= 60
  const progress = Math.min(100, (left / 600) * 100)

  const qr = (
    <div className="inline-block rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
      {invoice.qrText ? (
        <QRCodeSVG value={invoice.qrText} size={220} />
      ) : invoice.qrImage ? (
        <img src={invoice.qrImage} alt="QPay QR" className="h-[220px] w-[220px]" />
      ) : (
        <p className="p-4 text-sm text-stone-500">QR гаргах боломжгүй байна.</p>
      )}
    </div>
  )

  const banks = (
    <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
      {invoice.urls?.map((u) => (
        <a
          key={u.name}
          href={u.link}
          className="flex flex-col items-center gap-2 rounded-xl border border-stone-200 bg-white p-3 text-center text-xs text-stone-700 transition hover:border-stone-400 hover:shadow-sm active:scale-95"
        >
          {u.logo ? (
            <img src={u.logo} alt="" className="h-10 w-10 rounded-lg object-contain"
              onError={(e) => (e.currentTarget.style.display = "none")} />
          ) : (
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-stone-100 text-base font-semibold">
              {u.name?.[0]}
            </span>
          )}
          <span className="line-clamp-2 leading-tight">{u.name}</span>
        </a>
      ))}
    </div>
  )

  return (
    <div className="space-y-5">
      {/* Хугацаа */}
      <div className={`rounded-xl border p-3 ${urgent ? "border-red-200 bg-red-50" : "border-stone-200 bg-stone-50"}`}>
        <div className="flex items-center justify-between text-sm">
          <span className={urgent ? "text-red-700" : "text-stone-600"}>Төлөх хугацаа</span>
          <span className={`font-mono text-lg font-semibold ${urgent ? "text-red-700" : "text-stone-800"}`}>
            {fmt(left)}
          </span>
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-stone-200">
          <div
            className={`h-full transition-all duration-1000 ${urgent ? "bg-red-500" : "bg-amber-500"}`}
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* Дүн */}
      <div className="text-center">
        <p className="text-sm text-stone-500">Төлөх дүн</p>
        <p className="text-2xl font-bold">{Number(invoice.amount).toLocaleString()}₮</p>
      </div>

      {/* Төлөх арга */}
      {mobile ? (
        <>
          <div>
            <p className="mb-3 text-sm font-medium text-stone-700">1. Банкны апп сонгоно уу</p>
            {banks}
          </div>
          <details className="rounded-xl border border-stone-200 p-3">
            <summary className="cursor-pointer text-sm text-stone-600">QR код харах</summary>
            <div className="mt-3 text-center">{qr}</div>
          </details>
          <p className="text-center text-xs text-stone-500">
            2. Аппдаа төлбөрөө баталгаажуулаад энэ хуудас руу буцаж ирнэ үү
          </p>
        </>
      ) : (
        <div className="text-center">
          <ol className="mb-4 space-y-1 text-sm text-stone-600">
            <li>1. Банкны апп эсвэл QPay-аа утсан дээрээ нээнэ</li>
            <li>2. “QR уншуулах” сонгоод доорх кодыг уншуулна</li>
            <li>3. Дүнг шалгаад төлбөрөө баталгаажуулна</li>
          </ol>
          {qr}
        </div>
      )}

      {mobile && invoice.shortUrl && (
        <a href={invoice.shortUrl} target="_blank" rel="noreferrer"
          className="block text-center text-sm text-stone-500 underline">
          Төлбөрийн холбоос нээх
        </a>
      )}

      <div className="flex items-center justify-center gap-2 text-sm text-stone-500">
        <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-amber-500" />
        Төлбөр хүлээж байна... Төлсний дараа энэ хуудсыг хаахгүй байна уу
      </div>
    </div>
  )
}