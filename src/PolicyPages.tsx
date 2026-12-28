import './App.css'

type PolicyPage = 'contact' | 'terms' | 'refund'

const pageContent: Record<PolicyPage, { title: string; intro: string }> = {
  contact: {
    title: 'Contact AffiNexa Academy',
    intro: 'Need help with a course, access, or a payment? Get in touch with the AffiNexa team using the official contact channel below.',
  },
  terms: {
    title: 'Terms & Conditions',
    intro: 'Please read these terms before purchasing or using any learning programme offered through AffiNexa Academy.',
  },
  refund: {
    title: 'Refund & Cancellation Policy',
    intro: 'Please review this policy carefully before placing an order. All purchases made through AffiNexa Academy are final.',
  },
}

function BackLink() {
  return <a className="policy-back" href="/">← Back to AffiNexa Academy</a>
}

function ContactPage() {
  return (
    <main className="policy-page">
      <BackLink />
      <div className="section-label">WE'RE HERE TO HELP</div>
      <h1>{pageContent.contact.title}</h1>
      <p className="policy-lead">{pageContent.contact.intro}</p>
      <section className="policy-panel">
        <h2>AffiNexa AI Automations</h2>
        <p><strong>Website:</strong> <a href="https://affinexa.net" target="_blank" rel="noreferrer">https://affinexa.net</a></p>
        <p>For course-related enquiries, please use the contact channel available on the official AffiNexa website and mention “AffiNexa Academy” in your message.</p>
        <p>When contacting us about an order, please include the purchaser name, registered email address and payment/order reference. Do not share card details, UPI PINs or passwords.</p>
      </section>
      <BackLink />
    </main>
  )
}

function TermsPage() {
  return (
    <main className="policy-page">
      <BackLink />
      <div className="section-label">PLEASE READ BEFORE PURCHASE</div>
      <h1>{pageContent.terms.title}</h1>
      <p className="policy-lead">{pageContent.terms.intro}</p>
      <section className="policy-panel">
        <h2>1. About the courses</h2>
        <p>AffiNexa Academy offers digital learning programmes and curated learning resources. Course descriptions are provided to explain the subject matter and intended learning scope.</p>
        <h2>2. Orders and payment</h2>
        <p>Prices are displayed in Indian Rupees (INR). An order is considered placed after the payment process is successfully completed and the transaction is confirmed. Please review the selected course and price before paying.</p>
        <h2>3. Course access and use</h2>
        <p>Course access or learning materials, where provided, are intended for the purchaser's personal learning use. You must not copy, resell, redistribute, publish, or commercially exploit course materials without prior written permission.</p>
        <h2>4. Learning outcomes</h2>
        <p>Courses are educational in nature. We do not guarantee income, employment, audience growth, monetisation approval, business results, or any specific outcome. Results depend on individual effort, platform rules and other factors outside our control.</p>
        <h2>5. Acceptable use</h2>
        <p>You agree not to misuse the website, interfere with its operation, attempt unauthorised access, or use learning resources for unlawful purposes.</p>
        <h2>6. Third-party platforms and resources</h2>
        <p>Some learning references may link to third-party websites or platforms. Those services are governed by their own terms and privacy policies. AffiNexa Academy does not control third-party content, availability or decisions.</p>
        <h2>7. Changes and availability</h2>
        <p>We may update course content, learning references, website features or these terms when reasonably required. We will not use such updates to represent that a refund is available where this policy states otherwise.</p>
        <h2>8. Contact</h2>
        <p>For questions about these terms, visit the <a href="/contact">Contact Us</a> page and use the official AffiNexa contact channel.</p>
      </section>
      <BackLink />
    </main>
  )
}

function RefundPage() {
  return (
    <main className="policy-page">
      <BackLink />
      <div className="section-label">IMPORTANT PURCHASE INFORMATION</div>
      <h1>{pageContent.refund.title}</h1>
      <p className="policy-lead">{pageContent.refund.intro}</p>
      <section className="policy-panel">
        <h2>No refunds</h2>
        <p><strong>We have a no-refund policy. Once a course or learning programme has been purchased and payment has been completed, the sale is final and the amount paid is non-refundable.</strong></p>
        <h2>Before you purchase</h2>
        <p>Please review the course description, included learning resources and displayed price carefully before completing payment. If you have a question about a course, contact us before placing your order.</p>
        <h2>Cancellation</h2>
        <p>Customers may stop using a course or choose not to continue learning at any time. However, cancellation or non-use does not create an entitlement to a refund, full or partial.</p>
        <h2>Duplicate or failed transactions</h2>
        <p>If your bank or payment provider shows a debit for a transaction that appears failed, pending or duplicated, please first check the transaction status with your payment provider. You may contact us with the payment reference so that we can review the transaction record. This is a request to investigate a payment status, not a general refund entitlement.</p>
        <h2>Contact</h2>
        <p>For payment-status or course-access queries, visit the <a href="/contact">Contact Us</a> page and include your order or payment reference. Never send your full card number, CVV, UPI PIN or password.</p>
      </section>
      <BackLink />
    </main>
  )
}

export default function PolicyPages() {
  const path = window.location.pathname.replace(/\/+$/, '') || '/'
  if (path === '/contact') return <ContactPage />
  if (path === '/terms') return <TermsPage />
  if (path === '/refund-policy') return <RefundPage />
  return null
}
