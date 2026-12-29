import { useEffect, useState, type FormEvent } from 'react'

type Plan = 'single' | 'bundle'
type Course = 'youtube' | 'facebook'
declare global {
  interface Window {
    Cashfree?: (options: { mode: 'sandbox' | 'production' }) => {
      checkout: (options: { paymentSessionId: string; redirectTarget: '_self' }) => Promise<unknown>
    }
  }
}
const SDK_URL = 'https://sdk.cashfree.com/js/v3/cashfree.js'

function loadSdk(): Promise<void> {
  if (window.Cashfree) return Promise.resolve()
  return new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = SDK_URL
    script.async = true
    script.onload = () => resolve()
    script.onerror = () => reject(new Error('Could not load Cashfree checkout.'))
    document.head.appendChild(script)
  })
}

export function CheckoutButton({ plan }: { plan: Plan }) {
  const [open, setOpen] = useState(false)
  const [course, setCourse] = useState<Course>('youtube')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      const response = await fetch('/api/checkout/orders', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId: plan === 'bundle' ? 'bundle' : course, customerName: name, customerEmail: email, customerPhone: phone }),
      })
      const result = await response.json() as { error?: string; paymentSessionId?: string; mode?: 'sandbox' | 'production' }
      if (!response.ok || !result.paymentSessionId || !result.mode) throw new Error(result.error || 'Unable to start checkout.')
      await loadSdk()
      if (!window.Cashfree) throw new Error('Cashfree checkout did not initialise.')
      await window.Cashfree({ mode: result.mode }).checkout({ paymentSessionId: result.paymentSessionId, redirectTarget: '_self' })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.')
      setBusy(false)
    }
  }

  return <>
    <button className="price-btn checkout-trigger" type="button" onClick={() => setOpen(true)}>
      {plan === 'bundle' ? 'Get Both Courses ↗' : 'Choose a Course →'}
    </button>
    {open && <div className="checkout-backdrop" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget && !busy) setOpen(false)
    }}>
      <section className="checkout-dialog" role="dialog" aria-modal="true" aria-labelledby="checkout-title">
        <button className="checkout-close" type="button" aria-label="Close checkout" disabled={busy} onClick={() => setOpen(false)}>×</button>
        <div className="section-label">SECURE CHECKOUT</div>
        <h2 id="checkout-title">{plan === 'bundle' ? 'Complete Learning Bundle' : 'Choose Your Course'}</h2>
        <p className="checkout-price">{plan === 'bundle' ? '₹499' : '₹299'} <span>one-time payment</span></p>
        <form onSubmit={submit} className="checkout-form">
          {plan === 'single' && <label>Select course
            <select value={course} onChange={(event) => setCourse(event.target.value as Course)}>
              <option value="youtube">Faceless YouTube Channel — ₹299</option>
              <option value="facebook">Facebook Organic Growth — ₹299</option>
            </select>
          </label>}
          <label>Full name<input value={name} onChange={(event) => setName(event.target.value)} minLength={2} maxLength={80} autoComplete="name" required /></label>
          <label>Email address<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required /></label>
          <label>Mobile number<input type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} inputMode="tel" autoComplete="tel" placeholder="10-digit mobile number" required /></label>
          {error && <p className="checkout-error" role="alert">{error}</p>}
          <button className="checkout-submit" type="submit" disabled={busy}>{busy ? 'Connecting to Cashfree…' : 'Continue to secure payment'}</button>
          <p className="checkout-note">You will be redirected to Cashfree's secure payment page. Course enrolment is recorded only after server-side payment confirmation.</p>
        </form>
      </section>
    </div>}
  </>
}

export function CheckoutStatus() {
  const [message, setMessage] = useState(() =>
    new URLSearchParams(window.location.search).has('order_id')
      ? 'Checking your payment securely…'
      : '',
  )
  const [success, setSuccess] = useState(false)
  useEffect(() => {
    const orderId = new URLSearchParams(window.location.search).get('order_id')
    if (!orderId) return
    let cancelled = false
    fetch(`/api/checkout/orders/${encodeURIComponent(orderId)}`, { cache: 'no-store' })
      .then(async (response) => {
        const result = await response.json() as { status?: string; productName?: string; emailDeliveryStatus?: string; error?: string }
        if (!response.ok) throw new Error(result.error || 'Payment status could not be confirmed.')
        if (cancelled) return
        if (result.status === 'PAID') {
          setSuccess(true)
          setMessage(result.emailDeliveryStatus === 'SENT'\n            ? `Payment successful! Your enrolment for ${result.productName || 'the selected course'} is confirmed. Course access has been emailed to you.`\n            : result.emailDeliveryStatus === 'WAITING_FOR_LINKS'\n              ? `Payment successful! Your enrolment for ${result.productName || 'the selected course'} is confirmed. Course access email is being prepared.`\n              : `Payment successful! Your enrolment for ${result.productName || 'the selected course'} is confirmed. Your course access email is being processed.`)
        } else setMessage('Payment is not confirmed yet. Please wait and check again.')
      })
      .catch((err: unknown) => { if (!cancelled) setMessage(err instanceof Error ? err.message : 'Payment status could not be confirmed.') })
    return () => { cancelled = true }
  }, [])
  if (!message) return null
  return <div className={`checkout-status ${success ? 'success' : ''}`} role="status">
    <p>{message}</p>
    <button type="button" onClick={() => window.location.reload()}>Check status again</button>
  </div>
}
