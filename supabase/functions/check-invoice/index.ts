import { createClient } from "npm:@supabase/supabase-js@2"

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
}
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  })

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors })

  try {
    const { orderId } = await req.json()
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    )

    const { data: order } = await supabase
      .from("orders")
      .select("id, total, status, fulfilled_at, botxon_invoice_id, invoice_expires_at")
      .eq("id", orderId)
      .single()

    if (!order) return json({ status: "unknown" })
    if (order.fulfilled_at) return json({ status: "paid" })
    if (!order.botxon_invoice_id) return json({ status: "pending" })

    // Эхлээд Botxon-оос төлбөрийг шалгана (хугацаа дууссан ч төлөгдсөн байж болно)
    const res = await fetch(
      Deno.env.get("BOTXON_GATEWAY_URL") + "/api/gateway/v1/invoices/" + order.botxon_invoice_id,
      { headers: { Authorization: "Bearer " + Deno.env.get("BOTXON_GATEWAY_KEY") } }
    )
    if (res.ok) {
      const inv = await res.json()
      if (inv.status === "paid" && Number(inv.amount) === Math.round(Number(order.total))) {
        const { error } = await supabase.rpc("fulfill_order", { p_order: order.id })
        if (error) {
          console.error("fulfill_order failed", error)
          return json({ status: "error", detail: error.message }, 500)
        }
        return json({ status: "paid" })
      }
    }

    if (order.invoice_expires_at && Date.now() > new Date(order.invoice_expires_at).getTime()) {
      return json({ status: "expired" })
    }
    return json({ status: "pending" })
  } catch (e) {
    return json({ error: "server error", detail: String(e) }, 500)
  }
})