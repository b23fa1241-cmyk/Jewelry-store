import { createClient } from "npm:@supabase/supabase-js@2"

const enc = new TextEncoder()

async function hmacHex(secret: string, data: string) {
  const key = await crypto.subtle.importKey(
    "raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]
  )
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(data))
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("")
}

function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false
  let r = 0
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return r === 0
}

const ok = () =>
  new Response(JSON.stringify({ ok: true }), {
    headers: { "Content-Type": "application/json" },
  })

Deno.serve(async (req) => {
  const raw = await req.text()
  const sig = req.headers.get("x-botxon-signature") || ""
  const expected = "sha256=" + (await hmacHex(Deno.env.get("BOTXON_WEBHOOK_SECRET")!, raw))
  if (!safeEqual(sig, expected)) return new Response("bad signature", { status: 401 })

  let evt
  try {
    evt = JSON.parse(raw)
  } catch {
    return new Response("bad json", { status: 400 })
  }

  if (evt.event === "invoice.paid") {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    )

    const { data: order } = await supabase
      .from("orders")
      .select("id, total, status, fulfilled_at")
      .eq("id", evt.orderRef)
      .single()

    if (!order) {
      console.error("order not found", evt.orderRef)
      return ok()
    }

    // Аль хэдийн биелүүлсэн бол алгасна (давхар webhook / polling-тэй зэрэгцэх үед)
    if (order.fulfilled_at) return ok()

    // Дүнг захиалгынхаа дүнтэй тулгана (дутуу төлбөрөөс сэргийлнэ)
    if (Math.round(Number(order.total)) !== Number(evt.amount)) {
      console.error("amount mismatch", { expected: order.total, got: evt.amount, orderRef: evt.orderRef })
      return ok()
    }

    const { error } = await supabase.rpc("fulfill_order", { p_order: order.id })
    if (error) {
      // 500 буцаавал Botxon дахин оролдохгүй (нэг л удаа илгээнэ), тиймээс алдааг лог дээр үлдээж,
      // polling (check-invoice) нөөцөөр дахин оролдоно
      console.error("fulfill_order failed", error)
    }
  }

  return ok()
})