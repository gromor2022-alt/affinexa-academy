interface Statement { bind(...values: unknown[]): Statement; first<T = Record<string, unknown>>(): Promise<T | null>; run(): Promise<{ success: boolean }>; }
interface Database { prepare(sql: string): Statement; batch<T = unknown>(statements: Statement[]): Promise<T[]>; }
interface Env {
  DB: Database;
  CASHFREE_APP_ID: string;
  CASHFREE_SECRET_KEY: string;
  CASHFREE_MODE: "sandbox" | "production";
  RESEND_API_KEY?: string;
  COURSE_YOUTUBE_URL?: string;
  COURSE_FACEBOOK_URL?: string;
}
type Product = { amount: number; name: string; courses: string[] };
const PRODUCTS: Record<string, Product> = {
  youtube: { amount: 1, name: "Faceless YouTube Channel", courses: ["faceless-youtube"] },
  facebook: { amount: 1, name: "Facebook Organic Growth", courses: ["facebook-growth"] },
  bundle: { amount: 499, name: "AffiNexa Academy Complete Learning Bundle", courses: ["faceless-youtube", "facebook-growth"] },
};
const COURSE_NAMES: Record<string, string> = { "faceless-youtube": "Faceless YouTube Channel", "facebook-growth": "Facebook Organic Growth" };
const COURSE_URLS: Record<string, keyof Pick<Env, "COURSE_YOUTUBE_URL" | "COURSE_FACEBOOK_URL">> = {
  "faceless-youtube": "COURSE_YOUTUBE_URL",
  "facebook-growth": "COURSE_FACEBOOK_URL",
};
const EMAIL_FROM = "AffiNexa Academy <course@academy.affinexa.net>";
const EMAIL_REPLY_TO = "wecare@affinexa.net";
const API_VERSION = "2026-01-01";
const json = (data: unknown, status = 200) => Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
const base = (env: Env) => env.CASHFREE_MODE === "production" ? "https://api.cashfree.com/pg" : "https://sandbox.cashfree.com/pg";
const headers = (env: Env, extra: Record<string, string> = {}) => ({
  "Content-Type": "application/json", Accept: "application/json", "x-api-version": API_VERSION,
  "x-client-id": env.CASHFREE_APP_ID, "x-client-secret": env.CASHFREE_SECRET_KEY, ...extra,
});
const configured = (env: Env) => Boolean(env.CASHFREE_APP_ID?.trim() && env.CASHFREE_SECRET_KEY?.trim());
const phone10 = (value: string) => { const digits = value.replace(/\D/g, ""); return digits.length === 10 ? digits : digits.length === 12 && digits.startsWith("91") ? digits.slice(2) : null; };
const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char] ?? char);

function httpsUrl(value: string | undefined) {
  if (!value?.trim()) return null;
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" ? url.toString() : null;
  } catch { return null; }
}

async function enrol(db: Database, orderId: string, productId: string, at: string) {
  const product = PRODUCTS[productId];
  if (!product) return;
  await db.batch(product.courses.map((key) => db.prepare(
    "INSERT OR IGNORE INTO course_enrollments (order_id, course_key, course_name, created_at) VALUES (?, ?, ?, ?)",
  ).bind(orderId, key, COURSE_NAMES[key], at)));
}

async function deliverCourseEmail(orderId: string, env: Env) {
  if (!env.RESEND_API_KEY?.trim()) return;
  const order = await env.DB.prepare(
    "SELECT order_id, product_id, product_name, customer_name, customer_email FROM checkout_orders WHERE order_id = ? AND status = 'PAID'",
  ).bind(orderId).first<{ order_id: string; product_id: string; product_name: string; customer_name: string; customer_email: string }>();
  if (!order) return;

  const product = PRODUCTS[order.product_id];
  if (!product) return;
  const courseLinks = product.courses.map((key) => ({ name: COURSE_NAMES[key], url: httpsUrl(env[COURSE_URLS[key]]) }));
  if (courseLinks.some((course) => !course.url)) {
    await env.DB.prepare(
      "INSERT INTO course_delivery_emails (order_id, status, attempts, last_error, created_at, updated_at) VALUES (?, 'WAITING_FOR_LINKS', 0, 'Course access URL is not configured.', ?, ?) ON CONFLICT(order_id) DO UPDATE SET status = CASE WHEN course_delivery_emails.status = 'SENT' THEN 'SENT' ELSE 'WAITING_FOR_LINKS' END, last_error = CASE WHEN course_delivery_emails.status = 'SENT' THEN course_delivery_emails.last_error ELSE excluded.last_error END, updated_at = excluded.updated_at",
    ).bind(orderId, new Date().toISOString(), new Date().toISOString()).run();
    return;
  }

  const now = new Date().toISOString();
  await env.DB.prepare(
    "INSERT OR IGNORE INTO course_delivery_emails (order_id, status, attempts, created_at, updated_at) VALUES (?, 'PENDING', 0, ?, ?)",
  ).bind(orderId, now, now).run();

  // Claim atomically. A stale SENDING claim can be retried after ten minutes;
  // Resend's deterministic idempotency key protects against duplicate delivery.
  const staleBefore = new Date(Date.now() - 10 * 60 * 1000).toISOString();
  const claim = await env.DB.prepare(
    "UPDATE course_delivery_emails SET status = 'SENDING', attempts = attempts + 1, last_error = NULL, updated_at = ? WHERE order_id = ? AND (status IN ('PENDING', 'FAILED', 'WAITING_FOR_LINKS') OR (status = 'SENDING' AND updated_at < ?)) RETURNING order_id",
  ).bind(now, orderId, staleBefore).first<{ order_id: string }>();
  if (!claim) return;

  const links = courseLinks.map((course) => `<li><a href="${escapeHtml(course.url!)}">${escapeHtml(course.name)}</a></li>`).join("");
  const textLinks = courseLinks.map((course) => `${course.name}: ${course.url}`).join("\n");
  const html = `<!doctype html><html><body style="font-family:Arial,sans-serif;color:#18202b;line-height:1.6"><h1>Welcome to AffiNexa Academy, ${escapeHtml(order.customer_name)}!</h1><p>Your payment has been verified and your enrolment is confirmed.</p><p><strong>${escapeHtml(order.product_name)}</strong></p><p>Your course access:</p><ul>${links}</ul><p>Need help? Reply to this email or write to <a href="mailto:wecare@affinexa.net">wecare@affinexa.net</a>.</p><p>Learn. Create. Grow.<br/>AffiNexa Academy</p></body></html>`;
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
      "Idempotency-Key": `affinexa-academy-course-${orderId}`,
    },
    body: JSON.stringify({
      from: EMAIL_FROM,
      to: [order.customer_email],
      reply_to: EMAIL_REPLY_TO,
      subject: `Your AffiNexa Academy course access: ${order.product_name}`,
      html,
      text: `Welcome to AffiNexa Academy, ${order.customer_name}!\n\nYour payment has been verified and your enrolment is confirmed.\n\n${order.product_name}\n\nYour course access:\n${textLinks}\n\nNeed help? Reply to this email or write to ${EMAIL_REPLY_TO}.\n\nAffiNexa Academy`,
    }),
  });

  if (!response.ok) {
    await env.DB.prepare(
      "UPDATE course_delivery_emails SET status = 'FAILED', last_error = ?, updated_at = ? WHERE order_id = ? AND status = 'SENDING'",
    ).bind(`Resend API returned HTTP ${response.status}`, new Date().toISOString(), orderId).run();
    return;
  }

  const result = await response.json() as { id?: string };
  await env.DB.prepare(
    "UPDATE course_delivery_emails SET status = 'SENT', resend_email_id = ?, sent_at = ?, last_error = NULL, updated_at = ? WHERE order_id = ? AND status = 'SENDING'",
  ).bind(result.id ?? null, new Date().toISOString(), new Date().toISOString(), orderId).run();
}

async function confirmPaid(orderId: string, env: Env) {
  const saved = await env.DB.prepare(
    "SELECT order_id, product_id, amount, currency, status FROM checkout_orders WHERE order_id = ?",
  ).bind(orderId).first<{ order_id: string; product_id: string; amount: number; currency: string; status: string }>();
  if (!saved) throw new Error("NOT_FOUND");

  if (saved.status !== "PAID") {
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
  } else {
    // Keep enrolment repair-safe and email retries possible on later status checks/webhooks.
    await enrol(env.DB, orderId, saved.product_id, new Date().toISOString());
  }

  try { await deliverCourseEmail(orderId, env); } catch {
    // Payment confirmation must remain successful even if the email provider is temporarily unavailable.
    // The delivery row remains retryable on a subsequent status check or webhook.
  }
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
  if (productId !== "bundle" && email !== "gromor2022@gmail.com") return json({ error: "The temporary ₹1 payment test is restricted to the authorised test email address." }, 403);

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
    const delivery = await env.DB.prepare("SELECT status FROM course_delivery_emails WHERE order_id = ?")
      .bind(orderId).first<{ status: string }>();
    return json({ orderId, productName: saved.product_name, status: paid ? "PAID" : saved.status, amount: saved.amount, currency: saved.currency, emailDeliveryStatus: delivery?.status ?? "NOT_STARTED" });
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
