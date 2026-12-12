import { supabase } from "./supabase"

export async function createInvoice(orderId) {
  const { data, error } = await supabase.functions.invoke("create-invoice", { body: { orderId } })
  if (error) throw error
  return data // { id, qrText, qrImage, shortUrl, urls, amount, expiresAt }
}

// "paid" | "pending" | "expired" | "error" | "unknown"
export async function checkOrderStatus(orderId) {
  const { data, error } = await supabase.functions.invoke("check-invoice", { body: { orderId } })
  if (error) throw error
  return data.status
}