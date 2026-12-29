// Paystack Inline checkout (client) + server verification call.
// Only the PUBLIC key belongs here (VITE_PAYSTACK_PUBLIC_KEY). The secret
// key lives in Vercel server env as PAYSTACK_SECRET_KEY and is used only by
// api/paystack-verify.js — it must never reach the browser.

const publicKey = import.meta.env.VITE_PAYSTACK_PUBLIC_KEY
export const paystackConfigured = Boolean(publicKey)
export const paystackTestMode = Boolean(publicKey && publicKey.startsWith('pk_test_'))

let scriptPromise = null
function loadInline() {
  if (window.PaystackPop) return Promise.resolve(window.PaystackPop)
  if (!scriptPromise) {
    scriptPromise = new Promise((resolve, reject) => {
      const s = document.createElement('script')
      s.src = 'https://js.paystack.co/v1/inline.js'
      s.onload = () => window.PaystackPop ? resolve(window.PaystackPop) : reject(new Error('Paystack failed to load'))
      s.onerror = () => { scriptPromise = null; reject(new Error('Paystack failed to load — check your connection')) }
      document.head.appendChild(s)
    })
  }
  return scriptPromise
}

export const makeReference = prefix =>
  `SF-${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`.toUpperCase()

// Opens the Paystack popup. amountNgn is in naira; Paystack charges kobo.
export async function openPaystackCheckout({ email, amountNgn, reference, metadata, onSuccess, onClose }) {
  const PaystackPop = await loadInline()
  const handler = PaystackPop.setup({
    key: publicKey,
    email,
    amount: Math.round(amountNgn) * 100, // kobo
    currency: 'NGN',
    // All Paystack channels: card, bank transfer, USSD, bank, QR,
    // mobile money and EFT (each shows where Paystack/account supports it).
    channels: ['card', 'bank_transfer', 'ussd', 'bank', 'qr', 'mobile_money', 'eft'],
    ref: reference,
    metadata: { custom_fields: Object.entries(metadata || {}).map(([display_name, value]) => ({ display_name, variable_name: display_name.toLowerCase().replace(/\s+/g, '_'), value: String(value) })) },
    callback: response => onSuccess(response.reference || reference),
    onClose: () => onClose && onClose(),
  })
  handler.openIframe()
}

// Ask our serverless endpoint to verify the transaction with Paystack
// (secret key server-side). Returns { configured, status, amountKobo,
// currency, email, reference } or throws with a friendly message.
export async function verifyPayment(reference) {
  let res
  try {
    res = await fetch('/api/paystack-verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reference }),
    })
  } catch {
    throw new Error('Could not reach the payment verifier. Keep your reference and try Restore purchases later.')
  }
  const data = await res.json().catch(() => ({}))
  if (res.status === 501 || data.configured === false) {
    throw new Error('Payments are not configured yet on the server (missing PAYSTACK_SECRET_KEY). Your reference: ' + reference)
  }
  if (!res.ok) throw new Error(data.message || 'Payment verification failed. Keep your reference: ' + reference)
  return data
}
