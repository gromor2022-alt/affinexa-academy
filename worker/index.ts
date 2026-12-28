interface Statement { bind(...values: unknown[]): Statement; first<T = Record<string, unknown>>(): Promise<T | null>; run(): Promise<{ success: boolean }>; }
interface Database { prepare(sql: string): Statement; batch<T = unknown>(statements: Statement[]): Promise<T[]>; }
interface Env { DB: Database; CASHFREE_APP_ID: string; CASHFREE_SECRET_KEY: string; CASHFREE_MODE: "sandbox" | "production"; }
type Product = { amount: number; name: string; courses: string[] };
const PRODUCTS: Record<string, Product> = {
  youtube: { amount: 299, name: "Faceless YouTube Channel", courses: ["faceless-youtube"] },
  facebook: { amount: 299, name: "Facebook Organic Growth", courses: ["facebook-growth"] },
  bundle: { amount: 499, name: "AffiNexa Academy Complete Learning Bundle", courses: ["faceless-youtube", "facebook-growth"] },
};
const COURSE_NAMES: Record<string, string> = { "faceless-youtube": "Faceless YouTube Channel", "facebook-growth": "Facebook Organic Growth" };
const API_VERSION = "2025-01-01";
const json = (data: unknown, status = 200) => Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
const base = (env: Env) => env.CASHFREE_MODE === "production" ? "https://api.cashfree.com/pg" : "https://sandbox.cashfree.com/pg";
const headers = (env: Env, extra: Record<string, string> = {}) => ({
  "Content-Type": "application/json", Accept: "application/json", "x-api-version": API_VERSION,
  "x-client-id": env.CASHFREE_APP_ID, "x-client-secret": env.CASHFREE_SECRET_KEY, ...extra,
});
const configured = (env: Env) => Boolean(env.CASHFREE_APP_ID?.trim() && env.CASHFREE_SECRET_KEY?.trim());
const phone10 = (value: string) => { const digits = value.replace(/\D/g, ""); return digits.length === 10 ? digits : digits.length === 12 && digits.startsWith("91") ? digits.slice(2) : null; };

async function enrol(db: Database, orderId: string, productId: string, at: string) {
  const product = PRODUCTS[productId];
  if (!product) return;
  await db.batch(product.courses.map((key) => db.prepare(
    "INSERT OR IGNORE INTO course_enrollments (order_id, course_key, course_name, created_at) VALUES (?, ?, ?, ?)",
  ).bind(orderId, key, COURSE_NAMES[key], at)));
}

async function confirmPaid(orderId: string, env: Env) {
  const saved = await env.DB.prepare(
    "SELECT order_id, product_id, amount, currency, status FROM checkout_orders WHERE order_id = ?",
  ).bind(orderId).first<{ order_id: string; product_id: string; amount: number; currency: string; status: string }>();
  if (!saved) throw new Error("NOT_FOUND");
  if (saved.status === "PAID") return true;

  const response = await fetch(`${base(env)}/orders/${encodeURIComponent(orderId)}`, { headers: headers(env) });
  if (!response.ok) throw new Error("GATEWAY_CHECK_FAILED");
  const remote = await response.json() as { order_id?: string; order_status?: string; order_amount?: number | string; order_currency?: string };
  if (remote.order_id !== saved.order_id || Number(remote.order_amount) !== Number(saved.amount) || remote.order_currency !== saved.currency) {
    throw new Error("ORDER_MISMATCH");
  }
  if (remote.order_status !== "PAID") return false;

  const now = new Date().toISOString();
  await env.DB.prepare("UPDATE checkout_orders SET status = 'PAID', paid_at = ?, updated_at = ? WHERE order_id = ? AND status <> 'PAID'")
    .bind(now, now, orderId).run();
  await enrol(env.DB, orderId, saved.product_id, now);
  return true;
}

async function createOrder(request: Request, env: Env) {
  if (request.headers.get("Origin") !== new URL(request.url).origin) return json({ error: "Invalid request origin." }, 403);
  if (!configured(env)) return json({ error: "Payment gateway is not configured yet." }, 503);
  let body: Record<string, unknown>;
  try { body = await request.json() as Record<string, unknown>; } catch { return json({ error: "Invalid request." }, 400); }

  const productId = typeof body.productId === "string" ? body.productId : "";
  const product = PRODUCTS[productId];
  const name = typeof body.customerName === "string" ? body.customerName.trim() : "";
  const email = typeof body.customerEmail === "string" ? body.customerEmail.trim().toLowerCase() : "";
  const phone = typeof body.customerPhone === "string" ? phone10(body.customerPhone) : null;
  if (!product) return json({ error: "Please select a valid course or bundle." }, 400);
  if (name.length < 2 || name.length > 80) return json({ error: "Please enter your name (2–80 characters)." }, 400);
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: "Please enter a valid email address." }, 400);
  if (!phone) return json({ error: "Please enter a valid 10-digit Indian mobile number." }, 400);

  const orderId = `afnx_${crypto.randomUUID().replace(/-/g, "")}`;
  const now = new Date().toISOString();
  const origin = new URL(request.url).origin;
  await env.DB.prepare(
    "INSERT INTO checkout_orders (order_id, product_id, product_name, amount, currency, customer_name, customer_email, customer_phone, status, created_at, updated_at) VALUES (?, ?, ?, ?, 'INR', ?, ?, ?, 'CREATING', ?, ?)",
  ).bind(orderId, productId, product.name, product.amount, name, email, phone, now, now).run();

  try {
    const response = await fetch(`${base(env)}/orders`, {
      method: "POST",
      headers: headers(env, { "x-idempotency-key": crypto.randomUUID(), "x-request-id": crypto.randomUUID() }),
      body: JSON.stringify({
        order_id: orderId, order_amount: product.amount, order_currency: "INR",
        customer_details: { customer_id: orderId, customer_name: name, customer_email: email, customer_phone: phone },
        order_meta: { return_url: `${origin}/?order_id={order_id}`, notify_url: `${origin}/api/checkout/webhook` },
        order_note: product.name, order_tags: { product_id: productId },
      }),
    });
    const result = await response.json() as { payment_session_id?: string };
    if (!response.ok || !result.payment_session_id) throw new Error("GATEWAY_CREATE_FAILED");
    await env.DB.prepare("UPDATE checkout_orders SET status = 'PENDING', updated_at = ? WHERE order_id = ?")
      .bind(new Date().toISOString(), orderId).run();
    return json({ orderId, paymentSessionId: result.payment_session_id, mode: env.CASHFREE_MODE });
  } catch {
    await env.DB.prepare("UPDATE checkout_orders SET status = 'CREATE_FAILED', updated_at = ? WHERE order_id = ?")
      .bind(new Date().toISOString(), orderId).run();
    return json({ error: "Cashfree could not create the order. Please try again." }, 502);
  }
}

async function validWebhook(raw: string, timestamp: string, signature: string, secret: string) {
  if (!timestamp || !signature) return false;
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const signed = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(timestamp + raw));
  const expected = btoa(String.fromCharCode(...new Uint8Array(signed)));
  if (expected.length !== signature.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ signature.charCodeAt(i);
  return diff === 0;
}

async function webhook(request: Request, env: Env) {
  if (!configured(env)) return json({ error: "Not configured." }, 503);
  const raw = await request.text();
  const ok = await validWebhook(raw, request.headers.get("x-webhook-timestamp") ?? "", request.headers.get("x-webhook-signature") ?? "", env.CASHFREE_SECRET_KEY);
  if (!ok) return json({ error: "Invalid webhook signature." }, 401);
  let event: { data?: { order?: { order_id?: string }; payment?: { payment_status?: string } } };
  try { event = JSON.parse(raw); } catch { return json({ error: "Invalid webhook payload." }, 400); }
  const orderId = event.data?.order?.order_id;
  if (orderId && event.data?.payment?.payment_status === "SUCCESS") {
    try { await confirmPaid(orderId, env); } catch { return json({ error: "Order verification failed." }, 502); }
  }
  return json({ received: true });
}

async function orderStatus(orderId: string, env: Env) {
  if (!/^[A-Za-z0-9_-]{3,45}$/.test(orderId)) return json({ error: "Invalid order reference." }, 400);
  try {
    const paid = await confirmPaid(orderId, env);
    const saved = await env.DB.prepare("SELECT product_name, status, amount, currency FROM checkout_orders WHERE order_id = ?")
      .bind(orderId).first<{ product_name: string; status: string; amount: number; currency: string }>();
    if (!saved) return json({ error: "Order not found." }, 404);
    return json({ orderId, productName: saved.product_name, status: paid ? "PAID" : saved.status, amount: saved.amount, currency: saved.currency });
  } catch (error) {
    if (error instanceof Error && error.message === "NOT_FOUND") return json({ error: "Order not found." }, 404);
    return json({ error: "Payment is not confirmed yet. Please try again shortly." }, 502);
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === "/api/checkout/orders" && request.method === "POST") return createOrder(request, env);
    if (url.pathname === "/api/checkout/webhook" && request.method === "POST") return webhook(request, env);
    const match = url.pathname.match(/^\/api\/checkout\/orders\/([^/]+)$/);
    if (match && request.method === "GET") return orderStatus(decodeURIComponent(match[1]), env);
    if (url.pathname.startsWith("/api/")) return json({ error: "API route not found." }, 404);
    return new Response("Not found", { status: 404 });
  },
};
