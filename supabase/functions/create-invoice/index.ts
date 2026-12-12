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

const TTL_MS = 10 * 60 * 1000

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors })

  try {
    const { orderId } = await req.json()
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    )

    const token = (req.headers.get("Authorization") ?? "").replace("Bearer ", "")
    const { data: { user } } = await supabase.auth.getUser(token)

    const { data: order, error: orderErr } = await supabase
      .from("orders")
      .select("id, user_id, total, status, fulfilled_at")
      .eq("id", orderId)
      .single()

    if (orderErr || !order) return json({ error: "order not found", detail: orderErr?.message }, 400)
    if (!user || user.id !== order.user_id) return json({ error: "forbidden" }, 403)
    if (order.status === "paid" || order.fulfilled_at) return json({ error: "order already paid" }, 400)
    if (order.status === "cancelled") return json({ error: "order cancelled" }, 400)

    const amount = Math.round(Number(order.total))

    const res = await fetch(Deno.env.get("BOTXON_GATEWAY_URL") + "/api/gateway/v1/invoices", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + Deno.env.get("BOTXON_GATEWAY_KEY"),
      },
      body: JSON.stringify({
        amount,
        description: "Order " + order.id,
        orderRef: String(order.id),
      }),
    })

    if (!res.ok) {
      const text = await res.text()
      return json({ error: "gateway " + res.status, detail: text }, 502)
    }

    const invoice = await res.json()
    const expiresAt = new Date(Date.now() + TTL_MS).toISOString()

    await supabase
      .from("orders")
      .update({ botxon_invoice_id: invoice.id, invoice_expires_at: expiresAt })
      .eq("id", order.id)

    return json({ ...invoice, expiresAt })
  } catch (e) {
    return json({ error: "server error", detail: String(e) }, 500)
  }
})