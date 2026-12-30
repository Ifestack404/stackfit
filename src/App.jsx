import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { Link, NavLink, Route, Routes, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import {
  Activity, ArrowRight, BarChart3, CalendarDays, Check, ChevronRight, Clock, Dumbbell, Flame,
  Heart, Home, LayoutDashboard, Menu, Moon, Play, Pause, Plus, RotateCcw, Search, Sun,
  Target, Timer, Trash2, Trophy, X, Zap, Calculator, Users, Star, Download, Video, Cloud, LogOut, Eye, EyeOff, SlidersHorizontal, UserRound, Lock, CreditCard, ShieldCheck,
} from 'lucide-react'
import { PROGRAMS, WORKOUTS, COACHES, PLANS, TESTIMONIALS, FAQS, DAYS, GOALS, LEVELS, EQUIPMENT } from './data.js'
import { videoForExercise } from './videos.js'
import { supabase, supabaseConfigured, googleAuthEnabled } from './supabase.js'
import { paystackConfigured, paystackTestMode, openPaystackCheckout, verifyPayment, makeReference } from './payments.js'
import {
  Button, Badge, Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter,
  Input, Textarea, Label, Separator, Avatar, Progress, Alert, Tabs, Accordion, Dialog,
  Checkbox, RadioGroup, Switch, Select, Slider, Breadcrumb, Toast,
} from './ui.jsx'

const PORTFOLIO = 'https://ifeoluwaportfolio-ten.vercel.app/'
const WA = 'https://wa.me/2348055246808'
const RATE = 1550 // NGN per USD — Paystack charge rate (display rates below are approximate)
// Display currencies: approximate rates per 1 USD, for display only.
// Paystack always charges the NGN amount; see CheckoutDialog.
const CURRENCIES = {
  USD: { label: 'US Dollar', rate: 1 },
  NGN: { label: 'Nigerian Naira', rate: RATE },
  GBP: { label: 'British Pound', rate: 0.79 },
  EUR: { label: 'Euro', rate: 0.92 },
  KES: { label: 'Kenyan Shilling', rate: 129 },
  GHS: { label: 'Ghanaian Cedi', rate: 15.5 },
  ZAR: { label: 'South African Rand', rate: 18.2 },
  INR: { label: 'Indian Rupee', rate: 84 },
  AUD: { label: 'Australian Dollar', rate: 1.52 },
  CAD: { label: 'Canadian Dollar', rate: 1.36 },
}
const KG_PER_LB = 0.45359237
const CM_PER_IN = 2.54
const TIMEZONES = ['Africa/Lagos','Africa/Accra','Africa/Nairobi','Africa/Johannesburg','Europe/London','Europe/Madrid','Europe/Berlin','America/New_York','America/Chicago','America/Denver','America/Los_Angeles','America/Sao_Paulo','America/Toronto','Asia/Dubai','Asia/Kolkata','Asia/Singapore','Asia/Tokyo','Australia/Sydney','Pacific/Auckland','UTC']
const localTimezone = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC' } catch { return 'UTC' } }
// Convert a wall-clock date+time in tz to a UTC Date, then format in another tz.
function zonedToUtc(dateStr, timeStr, tz) {
  const [y, mo, d] = dateStr.split('-').map(Number)
  const [h, mi] = timeStr.split(':').map(Number)
  let utc = Date.UTC(y, mo - 1, d, h, mi)
  for (let i = 0; i < 2; i++) {
    const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: tz, hour12: false,
      year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
      .formatToParts(new Date(utc)).map(p => [p.type, p.value]))
    const asUtc = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour % 24, +parts.minute)
    utc += Date.UTC(y, mo - 1, d, h, mi) - asUtc
  }
  return new Date(utc)
}
const fmtInTz = (date, tz) => new Intl.DateTimeFormat('en-GB', { timeZone: tz, weekday: 'short',
  day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false }).format(date)

const load = (k, fb) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : fb } catch { return fb } }
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch {} }
const todayKey = () => new Date().toISOString().slice(0, 10)

const Store = createContext(null)
const useStore = () => useContext(Store)

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo({ top: 0, left: 0, behavior: 'instant' }) }, [pathname])
  return null
}

const CUES = [
  [/squat/i, 'Chest tall, knees track over toes, drive through mid-foot'],
  [/deadlift|rdl|hinge/i, 'Hinge at the hips, flat back, push the floor away'],
  [/bench|press|push-up|dip/i, 'Shoulder blades pinched, control the lowering phase'],
  [/row|pull/i, 'Pull elbow to hip, squeeze the shoulder blade'],
  [/lunge|split/i, 'Long step, torso tall, front knee tracks toes'],
  [/plank|hollow|dead bug|bird dog|boat/i, 'Ribs down, glutes tight, breathe behind the brace'],
  [/curl/i, 'Elbows pinned, full stretch at the bottom'],
  [/raise|fly|face pull/i, 'Lead with elbows, stop at shoulder height'],
  [/carry/i, 'Tall posture, ribs down, short quick steps'],
  [/swing/i, 'Snap the hips, arms are ropes, hinge not squat'],
  [/bridge|thrust/i, 'Chin tucked, ribs down, squeeze glutes at the top'],
  [/stretch|cat-cow|hip switch|opener|warrior|salutation|chair pose/i, 'Move slowly, breathe into the stretch, no forcing'],
  [/interval|jog|cool-down|strides|bike|sled|ropes|step-over|climber/i, 'Hard but repeatable pace, nasal breathing on recovery'],
  [/calf/i, 'Full stretch at bottom, pause at the top'],
  [/extension|pushdown/i, 'Elbows still, lock out without swinging'],
]
const cueFor = e => e.note || (CUES.find(([re]) => re.test(e.name))?.[1]) || 'Controlled reps, full range, stop 1–2 reps shy of failure'

function StoreProvider({ children }) {
  const [currency, setCurrency] = useState(() => { const c = load('sf-currency', 'USD'); return CURRENCIES[c] ? c : 'USD' })
  const [units, setUnits] = useState(() => load('sf-units', 'metric')) // 'metric' | 'imperial'
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('sf-dark'))
  const [favs, setFavs] = useState(() => load('sf-favs', []))
  const [done, setDone] = useState(() => load('sf-done', [])) // {id, date}
  const [plan, setPlan] = useState(() => load('sf-plan', { Monday: 'full-body-foundation', Wednesday: 'fat-burn-circuit', Friday: 'dumbbell-home' }))
  const [progress, setProgress] = useState(() => load('sf-progress', [
    { date: '2026-12-01', weight: 84.5, waist: 92, chest: 102 },
    { date: '2026-12-08', weight: 83.8, waist: 91, chest: 102 },
    { date: '2026-12-15', weight: 83.1, waist: 90, chest: 103 },
    { date: '2026-12-22', weight: 82.4, waist: 89, chest: 103 },
  ]))
  const [bookings, setBookings] = useState(() => load('sf-bookings', []))
  const [entitlements, setEntitlements] = useState(() => load('sf-entitlements', [])) // {key, reference, amountKobo, email, at}
  const [toast, setToast] = useState('')
  const [authUser, setAuthUser] = useState(null)
  const toastTimer = useRef(null)
  const syncing = useRef(false)

  // Supabase auth (optional — demo works without it, on localStorage)
  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => setAuthUser(data.session?.user || null))
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => setAuthUser(session?.user || null))
    return () => sub.subscription.unsubscribe()
  }, [])

  // On sign-in: pull cloud rows and merge with local data
  useEffect(() => {
    if (!supabase || !authUser) return
    syncing.current = true
    ;(async () => {
      try {
        const [pr, bk, fv, en] = await Promise.all([
          supabase.from('progress_entries').select('*').eq('user_id', authUser.id),
          supabase.from('bookings').select('*').eq('user_id', authUser.id),
          supabase.from('favourites').select('*').eq('user_id', authUser.id),
          supabase.from('entitlements').select('*').eq('user_id', authUser.id),
        ])
        if (pr.data?.length) setProgress(local => {
          const byDate = Object.fromEntries(local.map(x => [x.date, x]))
          pr.data.forEach(r => { byDate[r.entry_date] = { date: r.entry_date, weight: Number(r.weight), waist: Number(r.waist) || 0, chest: Number(r.chest) || 0 } })
          return Object.values(byDate)
        })
        if (bk.data?.length) setBookings(local => {
          const refs = new Set(local.map(b => b.ref))
          return [...local, ...bk.data.filter(r => !refs.has(r.ref)).map(r => ({
            ref: r.ref, coach: r.coach_id, coachName: r.coach_name, date: r.booking_date,
            time: r.booking_time, goal: r.goal, note: r.note || '', name: '', email: authUser.email }))]
        })
        if (fv.data?.length) setFavs(local => [...new Set([...local, ...fv.data.map(r => r.workout_id)])])
        // Restore purchases: cloud entitlements merge into local, and any
        // local-only purchase (paid before sign-in) is pushed up.
        const cloud = (en.data || []).map(r => ({ key: r.entitlement_key, reference: r.reference, amountKobo: r.amount_kobo, email: r.email, at: r.created_at }))
        setEntitlements(local => {
          const byKey = Object.fromEntries(local.map(e => [e.key, e]))
          cloud.forEach(e => { byKey[e.key] = e })
          const merged = Object.values(byKey)
          merged.filter(e => e.reference && !cloud.some(c => c.reference === e.reference)).forEach(e => {
            supabase.from('entitlements').insert({ user_id: authUser.id, entitlement_key: e.key, reference: e.reference, amount_kobo: e.amountKobo || null, currency: 'NGN', email: e.email || authUser.email }).then(() => {}, () => {})
            supabase.from('payments').insert({ user_id: authUser.id, reference: e.reference, entitlement_key: e.key, amount_kobo: e.amountKobo || 0, currency: 'NGN', email: e.email || authUser.email, status: 'success' }).then(() => {}, () => {})
          })
          return merged
        })
        showToast('Synced with your account ☁️')
      } catch { /* offline / tables not created yet: local data still works */ }
      syncing.current = false
    })()
  }, [authUser?.id])

  // Push local changes to Supabase when signed in
  useEffect(() => {
    if (!supabase || !authUser || syncing.current) return
    const rows = progress.map(x => ({ user_id: authUser.id, entry_date: x.date, weight: x.weight, waist: x.waist || null, chest: x.chest || null }))
    if (rows.length) supabase.from('progress_entries').upsert(rows, { onConflict: 'user_id,entry_date' }).then(() => {}, () => {})
  }, [progress, authUser?.id])
  useEffect(() => {
    if (!supabase || !authUser || syncing.current || !bookings.length) return
    const rows = bookings.map(b => ({ user_id: authUser.id, ref: b.ref, coach_id: b.coach, coach_name: b.coachName, booking_date: b.date || null, booking_time: b.time, goal: b.goal, note: b.note || '' }))
    supabase.from('bookings').upsert(rows, { onConflict: 'user_id,ref' }).then(() => {}, () => {})
  }, [bookings, authUser?.id])
  useEffect(() => {
    if (!supabase || !authUser || syncing.current) return
    ;(async () => {
      await supabase.from('favourites').delete().eq('user_id', authUser.id)
      if (favs.length) await supabase.from('favourites').insert(favs.map(id => ({ user_id: authUser.id, workout_id: id })))
    })().catch(() => {})
  }, [favs, authUser?.id])

  useEffect(() => save('sf-currency', currency), [currency])
  useEffect(() => save('sf-units', units), [units])
  useEffect(() => save('sf-favs', favs), [favs])
  useEffect(() => save('sf-done', done), [done])
  useEffect(() => save('sf-plan', plan), [plan])
  useEffect(() => save('sf-progress', progress), [progress])
  useEffect(() => save('sf-bookings', bookings), [bookings])
  useEffect(() => save('sf-entitlements', entitlements), [entitlements])
  useEffect(() => {
    document.documentElement.classList.toggle('sf-dark', dark)
    try { localStorage.setItem('sf-theme', dark ? 'dark' : 'light') } catch {}
  }, [dark])

  const showToast = msg => {
    setToast(msg); clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setToast(''), 3200)
  }
  const money = usd => {
    if (currency === 'NGN') return '₦' + (Math.round(usd * RATE / 500) * 500).toLocaleString()
    const amount = usd * (CURRENCIES[currency]?.rate || 1)
    return new Intl.NumberFormat('en', { style: 'currency', currency, maximumFractionDigits: 0 }).format(amount)
  }
  const fmtWeight = kg => kg == null || kg === '' ? '—'
    : units === 'imperial' ? (kg / KG_PER_LB).toFixed(1) + ' lb' : Number(kg).toFixed(1) + ' kg'
  const fmtLength = cm => !cm ? '—'
    : units === 'imperial' ? (cm / CM_PER_IN).toFixed(1) + ' in' : Math.round(cm) + ' cm'
  const toggleFav = id => setFavs(f => f.includes(id) ? f.filter(x => x !== id) : [...f, id])
  const ngnOf = usd => Math.round(usd * RATE / 500) * 500
  const hasEntitlement = key => entitlements.some(e => e.key === key)
  const hasMembership = entitlements.some(e => e.key.startsWith('plan:'))
  // A premium workout/program unlocks with any membership, or by buying
  // that program. Free content is never locked.
  const programUnlocked = p => !p.premium || hasMembership || hasEntitlement(`program:${p.id}`)
  const workoutUnlocked = w => !w.premium || hasMembership || hasEntitlement(`program:${w.program}`)
  const grantEntitlement = async entry => {
    setEntitlements(local => [...local.filter(e => e.key !== entry.key), entry])
    if (supabase && authUser) {
      try {
        await supabase.from('entitlements').insert({ user_id: authUser.id, entitlement_key: entry.key, reference: entry.reference, amount_kobo: entry.amountKobo || null, currency: 'NGN', email: entry.email || authUser.email })
        await supabase.from('payments').insert({ user_id: authUser.id, reference: entry.reference, entitlement_key: entry.key, amount_kobo: entry.amountKobo || 0, currency: 'NGN', email: entry.email || authUser.email, status: 'success' })
      } catch { /* tables not created yet: local entitlement still unlocks on this device */ }
    }
  }
  const completeWorkout = id => {
    setDone(d => [...d, { id, date: todayKey() }])
    showToast('Workout logged. Streak updated 🔥')
  }
  const streak = useMemo(() => {
    const days = new Set(done.map(d => d.date))
    let s = 0; const cur = new Date()
    if (!days.has(todayKey())) cur.setDate(cur.getDate() - 1)
    while (days.has(cur.toISOString().slice(0, 10))) { s++; cur.setDate(cur.getDate() - 1) }
    return s
  }, [done])

  const value = { currency, setCurrency, units, setUnits, fmtWeight, fmtLength, dark, setDark, favs, toggleFav, done, completeWorkout,
    plan, setPlan, progress, setProgress, bookings, setBookings, toast, showToast, money, streak, authUser,
    entitlements, hasEntitlement, hasMembership, programUnlocked, workoutUnlocked, grantEntitlement, ngnOf }
  return <Store.Provider value={value}>{children}<Toast toast={toast} /></Store.Provider>
}

function Header() {
  const { currency, setCurrency, dark, setDark, authUser } = useStore()
  const [open, setOpen] = useState(false)
  const links = [['/', 'Home'], ['/programs', 'Programs'], ['/workouts', 'Workouts'], ['/plan', 'Plan'],
    ['/progress', 'Progress'], ['/coaches', 'Coaches'], ['/pricing', 'Pricing'], ['/dashboard', 'Dashboard']]
  return <header className="header">
    <div className="wrap header-in">
      <Link to="/" className="logo"><span className="logo-mark"><Dumbbell size={20} /></span>STACK<span className="accent">FIT</span></Link>
      <nav className="nav">{links.map(([to, label]) =>
        <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => isActive ? 'nav-active' : ''}>{label}</NavLink>)}
      </nav>
      <div className="header-actions">
        <select className="pill-btn currency-select" value={currency} aria-label="Display currency"
          title="Display currency (approximate rates; Paystack charges in NGN)"
          onChange={e => setCurrency(e.target.value)}>
          {Object.entries(CURRENCIES).map(([code, c]) =>
            <option key={code} value={code}>{code} · {c.label}</option>)}
        </select>
        <button className="icon-btn" onClick={() => setDark(!dark)} aria-label="Toggle dark mode">
          {dark ? <Sun size={18} /> : <Moon size={18} />}</button>
        <Link to="/account" className="btn btn-outline btn-sm signin-btn"><UserRound size={15} /> {authUser ? 'Account' : 'Sign in'}</Link>
        <Link to="/book" className="btn btn-default btn-sm hide-mobile">Free consultation</Link>
        <button className="icon-btn burger" onClick={() => setOpen(!open)} aria-label="Menu">
          {open ? <X size={20} /> : <Menu size={20} />}</button>
      </div>
    </div>
    {open && <nav className="mobile-nav">{links.map(([to, label]) =>
      <NavLink key={to} to={to} end={to === '/'} onClick={() => setOpen(false)}>{label}</NavLink>)}
      <NavLink to="/account" onClick={() => setOpen(false)}>{authUser ? 'My account' : 'Sign in'}</NavLink>
      <NavLink to="/book" onClick={() => setOpen(false)}>Book free consultation</NavLink>
      <NavLink to="/calculator" onClick={() => setOpen(false)}>BMI / calorie calculator</NavLink>
    </nav>}
  </header>
}

function Footer() {
  return <footer className="footer">
    <div className="wrap footer-grid">
      <div>
        <div className="logo"><span className="logo-mark"><Dumbbell size={20} /></span>STACK<span className="accent">FIT</span></div>
        <p>Online fitness coaching for members worldwide — train from any country, in your currency, your units and your timezone. Programs, tracking and coach booking in one app.</p>
        <span className="footer-demo">Concept demo by IFE STACK</span>
      </div>
      <div><h4>Train</h4>
        <Link to="/programs">Programs</Link><Link to="/workouts">Workout library</Link>
        <Link to="/plan">Weekly plan builder</Link><Link to="/calculator">BMI / calorie calculator</Link></div>
      <div><h4>Coaching</h4>
        <Link to="/coaches">Meet the coaches</Link><Link to="/pricing">Membership</Link>
        <Link to="/book">Free consultation</Link><Link to="/dashboard">My dashboard</Link></div>
      <div><h4>Want an app like this?</h4>
        <p>Built by <strong>IFE STACK</strong> — MVPs, web apps & automations for startups and businesses.</p>
        <a className="btn btn-default btn-sm" href={PORTFOLIO} target="_blank" rel="noreferrer">Hire IFE STACK <ArrowRight size={15} /></a>
        <a className="footer-wa" href={WA} target="_blank" rel="noreferrer">WhatsApp: 08055246808</a>
        <InstallApp />
      </div>
    </div>
    <div className="wrap footer-base">© 2026 StackFit · Online coaching, worldwide · Concept demo built by IFE STACK · Premium unlocks via Paystack (NGN)</div>
  </footer>
}

function TabBar() {
  const items = [['/', Home, 'Home'], ['/workouts', Dumbbell, 'Workouts'], ['/plan', CalendarDays, 'Plan'],
    ['/progress', BarChart3, 'Progress'], ['/dashboard', LayoutDashboard, 'Dashboard']]
  return <nav className="tabbar" aria-label="Mobile">
    {items.map(([to, Icon, label]) =>
      <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => isActive ? 'tab-active-link' : ''}>
        <Icon size={20} /><span>{label}</span></NavLink>)}
  </nav>
}

const SectionHead = ({ eyebrow, title, sub }) =>
  <div className="section-head"><Badge variant="soft">{eyebrow}</Badge><h2>{title}</h2>{sub && <p>{sub}</p>}</div>


// Paystack checkout dialog. item: { key, title, priceUsd, blurb }
// Paystack charges NGN (kobo); the USD toggle is display-only.
function CheckoutDialog({ item, onClose }) {
  const { money, currency, ngnOf, authUser, grantEntitlement, showToast } = useStore()
  const [email, setEmail] = useState(authUser?.email || '')
  const [state, setState] = useState('idle') // idle | paying | verifying | success | error
  const [message, setMessage] = useState('')
  const [receipt, setReceipt] = useState(null)
  useEffect(() => { if (authUser?.email) setEmail(authUser.email) }, [authUser?.email])
  if (!item) return null
  const amountNgn = ngnOf(item.priceUsd)
  const pay = async e => {
    e.preventDefault()
    if (!paystackConfigured) return
    setState('paying'); setMessage('')
    const reference = makeReference(item.key.replace(/[^a-z0-9]/gi, '').slice(0, 10))
    try {
      await openPaystackCheckout({
        email, amountNgn, reference,
        metadata: { Item: item.title, Entitlement: item.key },
        onClose: () => { setState('idle'); setMessage('Checkout closed — no payment was taken. Tap Pay when you are ready.') },
        onSuccess: async ref => {
          setState('verifying')
          try {
            const v = await verifyPayment(ref)
            if (v.status !== 'success') throw new Error(`Payment status is "${v.status}" — not completed. Reference: ${ref}`)
            if (v.currency !== 'NGN' || v.amountKobo !== amountNgn * 100)
              throw new Error(`Amount mismatch — expected ₦${amountNgn.toLocaleString()}, Paystack reported ${v.currency} ${(v.amountKobo / 100).toLocaleString()}. Reference: ${ref}`)
            await grantEntitlement({ key: item.key, reference: ref, amountKobo: v.amountKobo, email: v.email || email, at: new Date().toISOString() })
            setReceipt({ reference: ref, amountNgn }); setState('success')
            showToast('Payment confirmed — unlocked 🎉')
          } catch (err) { setState('error'); setMessage(err.message) }
        },
      })
    } catch (err) { setState('error'); setMessage(err.message) }
  }
  return <Dialog open={!!item} onClose={onClose} title={state === 'success' ? 'You are in 🎉' : `Unlock ${item.title}`}>
    {state === 'success' ? <div className="form center">
      <span className="success-mark"><Check size={30} /></span>
      <p><strong>{item.title}</strong> is unlocked{authUser ? ' and saved to your account — sign in on any device to restore it.' : ' on this device. Sign in to save it to your account.'}</p>
      <p className="muted small">Receipt reference<br /><strong className="receipt-ref">{receipt.reference}</strong><br />₦{receipt.amountNgn.toLocaleString()} via Paystack{paystackTestMode ? ' · test mode' : ''}</p>
      <Button className="btn-block btn-lg" onClick={onClose}>Start training</Button>
    </div> : <form className="form" onSubmit={pay}>
      <p className="muted">{item.blurb}</p>
      <div className="row-between"><span>{item.title}</span>
        <strong>₦{amountNgn.toLocaleString()}{currency !== 'NGN' && <> <span className="muted small">(≈ {money(item.priceUsd)} display)</span></>}</strong></div>
      <Separator />
      {!paystackConfigured && <Alert title="Payments not configured yet">Paystack keys have not been added to this deployment yet, so checkout is disabled. Free workouts stay free — premium content unlocks once payments are switched on.</Alert>}
      {paystackConfigured && paystackTestMode && <Alert title="Test mode">This deployment uses Paystack test keys — pay by test card 4084 0840 8408 4081 (any future expiry, CVV 408) or choose bank transfer / USSD in the checkout. No real money moves.</Alert>}
      <div><Label>Email for receipt</Label>
        <Input required type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={e => setEmail(e.target.value)} /></div>
      {message && <Alert title={state === 'error' ? 'Payment not completed' : 'Heads up'}>{message}</Alert>}
      <Button type="submit" className="btn-block btn-lg" disabled={!paystackConfigured || state === 'paying' || state === 'verifying'}>
        <CreditCard size={17} /> {state === 'verifying' ? 'Verifying payment…' : state === 'paying' ? 'Opening Paystack…' : `Pay ₦${amountNgn.toLocaleString()} with Paystack`}</Button>
      <p className="small muted center"><ShieldCheck size={13} /> Card, bank transfer or USSD via Paystack. Amount charged in naira (₦) via Paystack; other currencies are approximate display prices only.</p>
      {!authUser && <p className="small muted center">Tip: <Link to="/account" className="inline-link">sign in first</Link> so your purchase restores on every device.</p>}
    </form>}
  </Dialog>
}

const LockOverlay = ({ label = 'Premium' }) =>
  <span className="lock-overlay"><span className="lock-chip"><Lock size={15} /> {label} · Unlock</span></span>

function WorkoutCard({ w }) {
  const { favs, toggleFav, done, workoutUnlocked } = useStore()
  const fav = favs.includes(w.id)
  const completed = done.some(d => d.id === w.id)
  const locked = !workoutUnlocked(w)
  return <Card className="workout-card">
    <Link to={`/workout/${w.id}`} className="workout-img">
      <img src={w.img} alt={w.title} loading="lazy" className={locked ? 'img-locked' : ''} />
      {locked ? <LockOverlay /> : <span className="play-chip"><Play size={16} /></span>}
      {completed && <span className="done-chip"><Check size={13} /> Done</span>}
    </Link>
    <CardContent>
      <div className="row-between">
        <span className="chip-row">{w.premium
          ? <Badge>{locked ? '🔒 Premium' : '⭐ Premium · Unlocked'}</Badge>
          : <Badge variant="soft">Free</Badge>}<Badge variant="soft">{w.goal}</Badge></span>
        <button className={`icon-btn fav ${fav ? 'fav-on' : ''}`} aria-label={fav ? 'Remove favourite' : 'Save favourite'}
          onClick={() => toggleFav(w.id)}><Heart size={17} fill={fav ? 'currentColor' : 'none'} /></button>
      </div>
      <Link to={`/workout/${w.id}`} className="workout-title">{w.title}</Link>
      <p className="muted small">{w.desc}</p>
      <div className="meta-row">
        <span><Clock size={14} /> {w.mins} min</span>
        <span><Flame size={14} /> {w.kcal} kcal</span>
        <span>{w.level}</span><span>{w.equipment}</span>
      </div>
    </CardContent>
  </Card>
}

function ProgramCard({ p }) {
  const { money, programUnlocked } = useStore()
  const navigate = useNavigate()
  const locked = !programUnlocked(p)
  return <Card className="program-card">
    <div className="program-img"><img src={p.img} alt={p.name} loading="lazy" className={locked ? 'img-locked' : ''} />
      {p.tag && <span className="tag-chip">{p.tag}</span>}
      {locked && <LockOverlay label="Premium program" />}</div>
    <CardContent>
      <div className="row-between"><span className="chip-row">{p.premium
          ? <Badge>{locked ? '🔒 Premium' : '⭐ Premium · Unlocked'}</Badge>
          : <Badge variant="soft">Free</Badge>}<Badge variant="soft">{p.goal}</Badge></span>
        <span className="muted small">{p.weeks} weeks · {p.sessions}</span></div>
      <CardTitle>{p.name}</CardTitle>
      <CardDescription>{p.desc}</CardDescription>
      <ul className="check-list">{p.points.map(pt => <li key={pt}><Check size={15} /> {pt}</li>)}</ul>
      <div className="card-spacer" />
      <Separator />
      <div className="row-between program-foot">
        <div className="price-wrap"><strong className="price">{money(p.price)}</strong><span className="muted small"> / program</span></div>
        <span className="muted small nowrap">{p.level}</span>
      </div>
      <div className="card-cta-row">
        <Button size="sm" onClick={() => navigate(`/program/${p.id}`)}>{locked ? <><Lock size={14} /> Unlock</> : p.premium ? 'Start program' : 'Enroll free'}</Button>
        <Button size="sm" variant="outline" onClick={() => navigate(`/workouts?goal=${encodeURIComponent(p.goal)}`)}>Workouts</Button>
      </div>
    </CardContent>
  </Card>
}

function Ring({ value, label, sub }) {
  const r = 52, c = 2 * Math.PI * r
  return <div className="ring-wrap">
    <svg width="132" height="132" viewBox="0 0 132 132">
      <circle cx="66" cy="66" r={r} className="ring-bg" />
      <circle cx="66" cy="66" r={r} className="ring-fg" strokeDasharray={c}
        strokeDashoffset={c - (Math.min(100, value) / 100) * c} />
    </svg>
    <div className="ring-center"><strong>{label}</strong><span>{sub}</span></div>
  </div>
}

function HomePage() {
  const { streak, done, plan } = useStore()
  const todayName = DAYS[(new Date().getDay() + 6) % 7]
  const todayWorkout = WORKOUTS.find(w => w.id === plan[todayName])
  const weekDone = done.filter(d => (Date.now() - new Date(d.date)) / 864e5 < 7).length
  return <main>
    <section className="hero wrap">
      <div className="hero-copy">
        <Badge variant="soft"><Zap size={13} /> Concept demo by IFE STACK · Online coaching, worldwide</Badge>
        <h1>Your coach, your plan, your progress — <span className="accent">one app.</span></h1>
        <p>StackFit turns scattered workouts into a coached system: programs for strength, fat loss, muscle and home training, a weekly plan builder, and progress you can actually see.</p>
        <div className="hero-ctas">
          <Link to="/book" className="btn btn-default btn-lg">Book free consultation <ArrowRight size={17} /></Link>
          <Link to="/workouts" className="btn btn-outline btn-lg">Browse workouts</Link>
        </div>
        <div className="hero-stats">
          <div><strong>{WORKOUTS.length}</strong><span>guided workouts</span></div>
          <div><strong>{PROGRAMS.length}</strong><span>coach programs</span></div>
          <div><strong>10</strong><span>display currencies</span></div>
        </div>
      </div>
      <div className="hero-visual">
        <img src="https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?auto=format&fit=crop&w=1100&q=80" alt="Athlete training with dumbbells" />
        <div className="hero-visual-shade" />
        <Card className="hero-card">
          <CardHeader><CardTitle>Today · {todayName}</CardTitle>
            <CardDescription>{todayWorkout ? todayWorkout.title : 'Upper Body Pump — your featured session'}</CardDescription></CardHeader>
          <CardContent className="hero-metrics">
            <Ring value={Math.max(25, Math.min(100, weekDone / 4 * 100))} label={`${weekDone}/4`} sub="this week" />
            <div className="metric-stack">
              <div className="metric"><Flame size={18} /><div><strong>{streak > 0 ? streak + ' day streak' : 'Day 1 starts now'}</strong><span>consistency beats intensity</span></div></div>
              <div className="metric"><Clock size={18} /><div><strong>{todayWorkout ? todayWorkout.mins + ' min' : '50 min'}</strong><span>today’s session</span></div></div>
              <div className="metric"><Target size={18} /><div><strong>{todayWorkout ? todayWorkout.level : 'Intermediate'}</strong><span>form videos included</span></div></div>
            </div>
          </CardContent>
          <CardFooter>
            <Link to={`/workout/${todayWorkout ? todayWorkout.id : 'upper-pump'}`} className="btn btn-default btn-block"><Play size={16} /> Start today’s workout</Link>
          </CardFooter>
        </Card>
      </div>
    </section>

    <section className="wrap proof-strip" aria-label="StackFit at a glance">
      <div><strong>{WORKOUTS.length}</strong><span>guided workouts with form videos</span></div>
      <div><strong>{PROGRAMS.length}</strong><span>coached programs, gym & home</span></div>
      <div><strong>{COACHES.length}</strong><span>demo coach profiles</span></div>
      <div><strong>Worldwide</strong><span>coaches across 4 continents</span></div>
      <span className="proof-note">Sample figures for this concept demo</span>
    </section>

    <section className="wrap section">
      <SectionHead eyebrow="Programs" title="Pick your goal. We build the weeks."
        sub="Eight coached tracks for gym and home — priced in your currency, wherever you train." />
      <div className="grid grid-4">{PROGRAMS.map(p => <ProgramCard key={p.id} p={p} />)}</div>
    </section>

    <section className="band">
      <div className="wrap band-grid">
        <div><Activity size={26} /><h3>Train anywhere</h3><p>Gym in London, living room in Nairobi, park in São Paulo — filter by equipment and go.</p></div>
        <div><BarChart3 size={26} /><h3>See progress</h3><p>Weight, measurements, streaks and charts that keep you honest.</p></div>
        <div><Users size={26} /><h3>Real coach check-ins</h3><p>Weekly reviews, form checks and meal frameworks that fit your food.</p></div>
        <div><Calculator size={26} /><h3>Know your numbers</h3><p>BMI and calorie targets in seconds — no guesswork.</p></div>
      </div>
    </section>

    <section className="wrap section">
      <SectionHead eyebrow="Workout library" title="Start with a favourite" sub="Guided sessions with sets, reps and rest timers." />
      <div className="grid grid-3">{WORKOUTS.slice(0, 3).map(w => <WorkoutCard key={w.id} w={w} />)}</div>
      <div className="center"><Link to="/workouts" className="btn btn-outline">See all {WORKOUTS.length} workouts <ChevronRight size={16} /></Link></div>
    </section>

    <section className="wrap section">
      <SectionHead eyebrow="Coaches" title="Coached by people, powered by the app" />
      <div className="grid grid-4">{COACHES.map(c => <CoachCard key={c.id} c={c} compact />)}</div>
    </section>

    <section className="wrap section">
      <SectionHead eyebrow="Demo testimonials" title="What members say" sub="Sample testimonials for this concept demo — labelled honestly, not real client reviews." />
      <div className="grid grid-3">{TESTIMONIALS.map(t =>
        <Card key={t.name}><CardContent>
          <div className="stars">{[1,2,3,4,5].map(i => <Star key={i} size={15} fill="currentColor" />)}</div>
          <p>“{t.text}”</p>
          <div className="row-gap"><Avatar name={t.name} size={36} /><div><strong>{t.name}</strong><div className="muted small">{t.city}</div></div></div>
        </CardContent></Card>)}
      </div>
    </section>

    <section className="wrap section">
      <div className="cta-band">
        <div><h2>First consultation is free.</h2><p>Tell a coach your goal — leave with a plan, joined or not.</p></div>
        <Link to="/book" className="btn btn-secondary btn-lg">Book my free call</Link>
      </div>
    </section>
  </main>
}

function CoachCard({ c, compact = false }) {
  const navigate = useNavigate()
  return <Card className="coach-card">
    <img className="coach-img" src={c.img} alt={c.name} loading="lazy" />
    <CardContent>
      <CardTitle>{c.name}</CardTitle>
      <CardDescription>{c.role} · {c.city}</CardDescription>
      {!compact && <p className="small">{c.bio}</p>}
      <div className="chip-row">{c.spec.map(s => <Badge key={s} variant="outline">{s}</Badge>)}</div>
      <div className="meta-row"><span>{c.years} yrs coaching</span><span>{c.city}</span></div>
      <span className="demo-note">Demo profile</span>
      <Button variant="outline" size="sm" className="btn-block"
        onClick={() => navigate(`/book?coach=${c.id}`)}>Book with {c.name.split(' ')[1]}</Button>
    </CardContent>
  </Card>
}

function Programs() {
  const [goal, setGoal] = useState('All')
  const [level, setLevel] = useState('All')
  const [sort, setSort] = useState('featured')
  const levels = ['All', ...new Set(PROGRAMS.map(p => p.level))]
  let list = PROGRAMS.filter(p => (goal === 'All' || p.goal === goal) && (level === 'All' || p.level === level))
  if (sort === 'price-low') list = [...list].sort((a, b) => a.price - b.price)
  if (sort === 'price-high') list = [...list].sort((a, b) => b.price - a.price)
  if (sort === 'weeks') list = [...list].sort((a, b) => a.weeks - b.weeks)
  return <main className="wrap section">
    <Breadcrumb items={[<Link key="h" to="/">Home</Link>, 'Programs']} />
    <SectionHead eyebrow="Programs" title="Eight tracks. One stronger you."
      sub="Every program includes the workout library, plan builder and progress tracker, wherever you are in the world. Coaching tiers add a human in your corner." />
    <Tabs tabs={GOALS.map(g => ({ value: g, label: g }))} value={goal} onChange={setGoal} />
    <div className="filter-row">
      <div><Label>Level</Label><Select value={level} onChange={e => setLevel(e.target.value)}>
        {levels.map(l => <option key={l}>{l}</option>)}</Select></div>
      <div><Label>Sort</Label><Select value={sort} onChange={e => setSort(e.target.value)}>
        <option value="featured">Featured</option><option value="price-low">Price: low to high</option>
        <option value="price-high">Price: high to low</option><option value="weeks">Shortest program</option></Select></div>
    </div>
    <p className="muted small">{list.length} program{list.length === 1 ? '' : 's'} found</p>
    {list.length ? <div className="grid grid-3">{list.map(p => <ProgramCard key={p.id} p={p} />)}</div>
      : <Card><CardContent className="empty"><h3>No programs match</h3>
          <Button variant="outline" onClick={() => { setGoal('All'); setLevel('All') }}>Clear filters</Button></CardContent></Card>}
    <Alert title="Free vs Premium">Free programs are open to everyone. 🔒 Premium programs unlock when you pay with Paystack (₦) or join any membership — your access is saved to your account.</Alert>
  </main>
}

const PROGRAM_COACH = { strength: 'tunde', fatloss: 'maya', muscle: 'chiamaka', home: 'derek', endurance: 'maya', mobility: 'derek', glutes: 'chiamaka', comeback: 'tunde' }

function ProgramDetail() {
  const { id } = useParams()
  const { money, showToast, programUnlocked, grantEntitlement, authUser } = useStore()
  const [enrolling, setEnrolling] = useState(false)
  const navigate = useNavigate()
  const p = PROGRAMS.find(x => x.id === id)
  if (!p) return <main className="wrap section"><Card><CardContent className="empty">
    <h3>Program not found</h3><Link to="/programs" className="btn btn-default">All programs</Link></CardContent></Card></main>
  const coach = COACHES.find(c => c.id === PROGRAM_COACH[p.id]) || COACHES[0]
  const locked = !programUnlocked(p)
  const sessions = WORKOUTS.filter(w => w.program === p.id)
  const included = [...p.points, 'Full workout library with form videos', 'Weekly plan builder', 'Progress tracker, streaks & charts', 'BMI / calorie tools']
  return <main className="wrap section">
    <Breadcrumb items={[<Link key="h" to="/">Home</Link>, <Link key="p" to="/programs">Programs</Link>, p.name]} />
    <div className="detail-grid">
      <div>
        <div className="detail-img-wrap"><img className={`detail-img ${locked ? 'img-locked' : ''}`} src={p.img} alt={p.name} />
          {locked && <LockOverlay label="Premium program" />}</div>
        <div className="detail-head"><span className="chip-row">{p.premium
          ? <Badge>{locked ? '🔒 Premium' : '⭐ Premium · Unlocked'}</Badge>
          : <Badge variant="soft">Free program</Badge>}<Badge variant="soft">{p.goal}</Badge></span>
          <h1>{p.name}</h1><p className="muted">{p.desc}</p></div>
        <div className="meta-row big-meta"><span><CalendarDays size={15} /> {p.weeks} weeks</span>
          <span><Dumbbell size={15} /> {p.sessions}</span><span>{p.level}</span><span>Coach: {coach.name.replace('Coach ', '')}</span></div>
        <Card><CardHeader><CardTitle>What’s included</CardTitle></CardHeader><CardContent>
          <ul className="check-list">{included.map(x => <li key={x}><Check size={16} /> {x}</li>)}</ul>
        </CardContent></Card>
        {sessions.length > 0 && <section className="section program-sessions">
          <SectionHead eyebrow="Inside the program" title="Sample sessions" />
          <div className="grid grid-2">{sessions.map(w => <WorkoutCard key={w.id} w={w} />)}</div>
        </section>}
      </div>
      <aside className="detail-side sticky-rail">
        <Card><CardContent>
          <div className="price-wrap"><strong className="price big">{money(p.price)}</strong><span className="muted"> / program</span></div>
          <p className="muted small">{p.weeks} weeks · {p.sessions} · starts any Monday.{p.premium ? ' Charged in naira (₦) via Paystack; other currencies are approximate display prices.' : ' Free — no payment needed.'}</p>
          {locked
            ? <Button className="btn-block btn-lg" onClick={() => setEnrolling(true)}><Lock size={16} /> Unlock with Paystack</Button>
            : p.premium
              ? <Button className="btn-block btn-lg" onClick={() => navigate(`/workouts?goal=${encodeURIComponent(p.goal)}`)}>⭐ Unlocked — start training</Button>
              : <Button className="btn-block btn-lg" onClick={async () => {
                  await grantEntitlement({ key: `program:${p.id}`, reference: makeReference('FREE'), amountKobo: 0, email: authUser?.email || null, at: new Date().toISOString() })
                  showToast(`${p.name} added — free program, starts Monday 🎉`)
                }}>Enroll free</Button>}
          {locked && <Link to="/pricing" className="btn btn-outline btn-block">Or unlock everything with membership</Link>}
          <Link to={`/book?coach=${coach.id}`} className="btn btn-outline btn-block">Book free consultation first</Link>
          <Separator />
          <div className="row-gap"><img className="avatar" src={coach.img} alt={coach.name} style={{ width: 52, height: 52, objectFit: 'cover' }} />
            <div><strong>{coach.name}</strong><div className="muted small">{coach.role} · {coach.city}</div></div></div>
          <span className="demo-note">Demo coach profile</span>
        </CardContent></Card>
      </aside>
    </div>
    <CheckoutDialog item={enrolling ? { key: `program:${p.id}`, title: p.name, priceUsd: p.price, blurb: `${p.weeks}-week premium program — unlocks every ${p.name} workout, form videos and the full session plan.` } : null}
      onClose={() => setEnrolling(false)} />
  </main>
}

function Workouts() {
  const [params] = useSearchParams()
  const { favs } = useStore()
  const [q, setQ] = useState('')
  const [goal, setGoal] = useState(params.get('goal') || 'All')
  const [level, setLevel] = useState('All')
  const [equip, setEquip] = useState('All')
  const [favOnly, setFavOnly] = useState(false)
  const [sort, setSort] = useState('featured')
  const [filtersOpen, setFiltersOpen] = useState(false)

  const list = useMemo(() => {
    let out = WORKOUTS.filter(w =>
      (goal === 'All' || w.goal === goal) &&
      (level === 'All' || w.level === level) &&
      (equip === 'All' || w.equipment === equip) &&
      (!favOnly || favs.includes(w.id)) &&
      (w.title + w.goal + w.equipment + w.exercises.map(e => e.name).join(' ')).toLowerCase().includes(q.toLowerCase()))
    if (sort === 'short') out = [...out].sort((a, b) => a.mins - b.mins)
    if (sort === 'burn') out = [...out].sort((a, b) => b.kcal - a.kcal)
    if (sort === 'az') out = [...out].sort((a, b) => a.title.localeCompare(b.title))
    return out
  }, [q, goal, level, equip, favOnly, sort, favs])

  return <main className="wrap section">
    <Breadcrumb items={[<Link key="h" to="/">Home</Link>, 'Workouts']} />
    <SectionHead eyebrow="Workout library" title="Find today’s session"
      sub="Search by workout or exercise — try “squat”, “kettlebell” or “mobility”." />
    <div className="search-row">
      <div className="search-box"><Search size={17} />
        <Input placeholder="Search workouts or exercises…" value={q} onChange={e => setQ(e.target.value)} aria-label="Search workouts" /></div>
      <Select value={sort} onChange={e => setSort(e.target.value)} aria-label="Sort workouts">
        <option value="featured">Featured</option><option value="short">Shortest first</option>
        <option value="burn">Most calories</option><option value="az">A – Z</option>
      </Select>
    </div>
    <button type="button" className="btn btn-outline btn-sm filter-toggle" aria-expanded={filtersOpen}
      onClick={() => setFiltersOpen(!filtersOpen)}><SlidersHorizontal size={15} /> {filtersOpen ? 'Hide filters' : 'Show filters'}</button>
    <div className={`filter-panel ${filtersOpen ? 'filter-open' : ''}`}>
    <Tabs tabs={GOALS.map(g => ({ value: g, label: g }))} value={goal} onChange={setGoal} />
    <div className="filter-row">
      <div><Label>Level</Label><Select value={level} onChange={e => setLevel(e.target.value)}>
        {LEVELS.map(l => <option key={l}>{l}</option>)}</Select></div>
      <div><Label>Equipment</Label><Select value={equip} onChange={e => setEquip(e.target.value)}>
        {EQUIPMENT.map(l => <option key={l}>{l}</option>)}</Select></div>
      <Switch label="Favourites only" checked={favOnly} onChange={setFavOnly} />
    </div>
    </div>
    <p className="muted small">{list.length} workout{list.length === 1 ? '' : 's'} found</p>
    {list.length
      ? <div className="grid grid-3">{list.map(w => <WorkoutCard key={w.id} w={w} />)}</div>
      : <Card><CardContent className="empty">
          <Search size={28} /><h3>No workouts match</h3>
          <p className="muted">Try clearing a filter — or search an exercise like “deadlift”.</p>
          <Button variant="outline" onClick={() => { setQ(''); setGoal('All'); setLevel('All'); setEquip('All'); setFavOnly(false) }}>Clear filters</Button>
        </CardContent></Card>}
  </main>
}

function RestTimer({ seconds }) {
  const [left, setLeft] = useState(seconds)
  const [running, setRunning] = useState(false)
  useEffect(() => { setLeft(seconds); setRunning(false) }, [seconds])
  useEffect(() => {
    if (!running) return
    const t = setInterval(() => setLeft(l => {
      if (l <= 1) { setRunning(false); return 0 }
      return l - 1
    }), 1000)
    return () => clearInterval(t)
  }, [running])
  const mm = String(Math.floor(left / 60)).padStart(1, '0')
  const ss = String(left % 60).padStart(2, '0')
  return <div className="timer">
    <Timer size={18} />
    <strong className={left === 0 ? 'accent' : ''}>{left === 0 ? 'Go! 💪' : `${mm}:${ss}`}</strong>
    <Button size="sm" variant={running ? 'outline' : 'default'} onClick={() => setRunning(!running)}>
      {running ? <><Pause size={14} /> Pause</> : <><Play size={14} /> Rest {seconds}s</>}</Button>
    <button className="icon-btn" aria-label="Reset timer" onClick={() => { setLeft(seconds); setRunning(false) }}>
      <RotateCcw size={15} /></button>
  </div>
}

function ExerciseVideo({ name }) {
  const [playing, setPlaying] = useState(false)
  const v = videoForExercise(name)
  if (playing) return <div className="video-wrap">
    <iframe src={`https://www.youtube-nocookie.com/embed/${v.id}?autoplay=1&rel=0`}
      title={`${name} form video — ${v.title}`} loading="lazy" allowFullScreen
      allow="accelerometer; autoplay; encrypted-media; picture-in-picture" />
  </div>
  return <button type="button" className="video-poster" onClick={() => setPlaying(true)}
    aria-label={`Play form video for ${name}`}>
    <img src={`https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`} alt="" loading="lazy" />
    <span className="video-play"><Play size={26} fill="currentColor" /></span>
    <span className="video-caption"><Video size={14} /> Watch form · {v.title}</span>
  </button>
}

function InstallApp() {
  const [prompt, setPrompt] = useState(null)
  useEffect(() => {
    const h = e => { e.preventDefault(); setPrompt(e) }
    window.addEventListener('beforeinstallprompt', h)
    return () => window.removeEventListener('beforeinstallprompt', h)
  }, [])
  if (!prompt) return null
  return <button className="btn btn-outline btn-sm" onClick={async () => { prompt.prompt(); setPrompt(null) }}>
    <Download size={15} /> Install StackFit app</button>
}

function WorkoutDetail() {
  const { id } = useParams()
  const { favs, toggleFav, completeWorkout, plan, setPlan, showToast, workoutUnlocked, money } = useStore()
  const [unlocking, setUnlocking] = useState(false)
  const [checked, setChecked] = useState({})
  const [rest, setRest] = useState(60)
  const [addDay, setAddDay] = useState('Monday')
  const [openVideo, setOpenVideo] = useState(0)
  const w = WORKOUTS.find(x => x.id === id)
  if (!w) return <main className="wrap section"><Card><CardContent className="empty">
    <h3>Workout not found</h3><Link to="/workouts" className="btn btn-default">Back to library</Link>
  </CardContent></Card></main>

  const locked = !workoutUnlocked(w)
  const program = PROGRAMS.find(x => x.id === w.program)
  const doneCount = w.exercises.filter((_, i) => checked[i]).length
  const pct = Math.round(doneCount / w.exercises.length * 100)
  const related = WORKOUTS.filter(x => x.id !== w.id && x.goal === w.goal).slice(0, 3)


  if (locked) return <main className="wrap section">
    <Breadcrumb items={[<Link key="h" to="/">Home</Link>, <Link key="w" to="/workouts">Workouts</Link>, w.title]} />
    <div className="detail-grid">
      <div>
        <div className="detail-img-wrap"><img className="detail-img img-locked" src={w.img} alt={w.title} />
          <LockOverlay label="Premium workout" /></div>
        <div className="detail-head"><span className="chip-row"><Badge>🔒 Premium</Badge><Badge variant="soft">{w.goal}</Badge></span>
          <h1>{w.title}</h1><p className="muted">{w.desc}</p></div>
        <div className="meta-row big-meta">
          <span><Clock size={15} /> {w.mins} min</span><span><Flame size={15} /> ~{w.kcal} kcal</span>
          <span>{w.level}</span><span>{w.equipment}</span><span>{w.exercises.length} exercises</span>
        </div>
        <Card className="paywall-card"><CardContent>
          <span className="success-mark"><Lock size={28} /></span>
          <h2>This workout is locked</h2>
          <p className="muted">Exercises, sets/reps and form videos unlock when you buy {program ? <strong>{program.name}</strong> : 'the program'} or join any membership. Free workouts in the library stay free.</p>
          <ul className="check-list">
            <li><Check size={16} /> {w.exercises.length} coached exercises with form videos</li>
            <li><Check size={16} /> Rest timer, logging and streak tracking</li>
            <li><Check size={16} /> Access saved to your account — restore on any device</li>
          </ul>
          {program && <Button className="btn-block btn-lg" onClick={() => setUnlocking(true)}>
            <Lock size={16} /> Unlock {program.name} — {money(program.price)}</Button>}
          <Link to="/pricing" className="btn btn-outline btn-block">Unlock everything with membership</Link>
          <Link to="/workouts" className="btn btn-ghost btn-block">Browse free workouts instead</Link>
        </CardContent></Card>
      </div>
      <aside className="detail-side sticky-rail">
        <Card><CardHeader><CardTitle>Inside this session</CardTitle>
          <CardDescription>Preview only — details unlock after payment.</CardDescription></CardHeader>
          <CardContent><div className="exercise-list">
            {w.exercises.map((e, i) => <div key={i} className="exercise exercise-locked">
              <Lock size={16} /><div className="exercise-main"><strong className="blurred">{e.name}</strong>
              <span className="muted small">Sets, reps & form video locked</span></div></div>)}
          </div></CardContent></Card>
      </aside>
    </div>
    <CheckoutDialog item={unlocking && program ? { key: `program:${program.id}`, title: program.name, priceUsd: program.price, blurb: `Unlocks ${w.title} and every premium ${program.name} workout.` } : null}
      onClose={() => setUnlocking(false)} />
    {related.length > 0 && <section className="section">
      <SectionHead eyebrow="Keep going" title={`More ${w.goal.toLowerCase()} sessions`} />
      <div className="grid grid-3">{related.map(r => <WorkoutCard key={r.id} w={r} />)}</div>
    </section>}
  </main>

  return <main className="wrap section">
    <Breadcrumb items={[<Link key="h" to="/">Home</Link>, <Link key="w" to="/workouts">Workouts</Link>, w.title]} />
    <div className="detail-grid">
      <div>
        <img className="detail-img" src={w.img} alt={w.title} />
        <div className="row-between detail-head">
          <div><Badge variant="soft">{w.goal}</Badge><h1>{w.title}</h1><p className="muted">{w.desc}</p></div>
          <button className={`icon-btn fav big ${favs.includes(w.id) ? 'fav-on' : ''}`}
            aria-label="Toggle favourite" onClick={() => toggleFav(w.id)}>
            <Heart size={20} fill={favs.includes(w.id) ? 'currentColor' : 'none'} /></button>
        </div>
        <div className="meta-row big-meta">
          <span><Clock size={15} /> {w.mins} min</span><span><Flame size={15} /> ~{w.kcal} kcal</span>
          <span>{w.level}</span><span>{w.equipment}</span><span>{w.exercises.length} exercises</span>
        </div>
        <Card>
          <CardHeader><CardTitle>Exercises</CardTitle>
            <CardDescription>Tap Form video to watch each movement, tick exercises off, rest with the timer, then log the workout.</CardDescription></CardHeader>
          <CardContent>
            <div className="row-between"><span className="small muted">{doneCount}/{w.exercises.length} done</span><strong>{pct}%</strong></div>
            <Progress value={pct} />
            <div className="exercise-list">
              {w.exercises.map((e, i) =>
                <div key={i} className={`exercise ${checked[i] ? 'exercise-done' : ''}`} role="button" tabIndex={0}
                  aria-pressed={!!checked[i]} aria-label={`Mark ${e.name} ${checked[i] ? 'not done' : 'done'}`}
                  onClick={() => setChecked({ ...checked, [i]: !checked[i] })}
                  onKeyDown={ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); setChecked({ ...checked, [i]: !checked[i] }) } }}>
                  <span className="exercise-check" onClick={ev => ev.stopPropagation()}>
                    <Checkbox checked={!!checked[i]} onChange={v => setChecked({ ...checked, [i]: v })} label="" /></span>
                  <div className="exercise-main">
                    <strong>{i + 1}. {e.name}</strong>
                    <span className="muted small cue">{cueFor(e)}</span>
                  </div>
                  <div className="exercise-meta">
                    <span>{e.sets} × {e.reps}</span>
                    <button className="rest-chip" onClick={ev => { ev.stopPropagation(); setRest(e.rest) }}>Rest {e.rest}s</button>
                    <button className="rest-chip video-chip" onClick={ev => { ev.stopPropagation(); setOpenVideo(openVideo === i ? -1 : i) }}>
                      <Video size={13} /> {openVideo === i ? 'Hide video' : 'Form video'}</button>
                  </div>
                  {openVideo === i && <div className="exercise-video" onClick={ev => ev.stopPropagation()}><ExerciseVideo name={e.name} /></div>}
                </div>)}
            </div>
            <Separator />
            <RestTimer seconds={rest} />
            <Button className="btn-block btn-lg" disabled={pct < 100}
              onClick={() => { completeWorkout(w.id); setChecked({}) }}>
              {pct < 100 ? `Finish all exercises to log (${pct}%)` : 'Log workout complete 🎉'}</Button>
          </CardContent>
        </Card>
      </div>
      <aside className="detail-side sticky-rail">
        <Card><CardHeader><CardTitle>Add to my week</CardTitle>
          <CardDescription>Slot this session into your weekly plan.</CardDescription></CardHeader>
          <CardContent>
            <Label>Day</Label>
            <Select value={addDay} onChange={e => setAddDay(e.target.value)}>
              {DAYS.map(d => <option key={d}>{d}</option>)}</Select>
            <Button className="btn-block" onClick={() => {
              setPlan({ ...plan, [addDay]: w.id }); showToast(`Added to ${addDay} ✓`)
            }}><Plus size={15} /> Add to {addDay}</Button>
            <Link to="/plan" className="btn btn-outline btn-block">View my week</Link>
          </CardContent></Card>
        <Card><CardHeader><CardTitle>Want this coached?</CardTitle>
          <CardDescription>A coach adjusts load, reps and food around sessions like this.</CardDescription></CardHeader>
          <CardContent><Link to="/book" className="btn btn-default btn-block">Free consultation</Link></CardContent></Card>
      </aside>
    </div>
    <div className="sticky-log-bar">
      <div><strong>{pct}%</strong><span>{doneCount}/{w.exercises.length} exercises</span></div>
      <Button disabled={pct < 100} onClick={() => { completeWorkout(w.id); setChecked({}) }}>
        {pct < 100 ? 'Finish to log' : 'Log workout 🎉'}</Button>
    </div>
    {related.length > 0 && <section className="section">
      <SectionHead eyebrow="Keep going" title={`More ${w.goal.toLowerCase()} sessions`} />
      <div className="grid grid-3">{related.map(r => <WorkoutCard key={r.id} w={r} />)}</div>
    </section>}
  </main>
}

function Plan() {
  const { plan, setPlan, done, showToast } = useStore()
  const todayName = DAYS[(new Date().getDay() + 6) % 7]
  const planned = DAYS.filter(d => plan[d]).length
  const totalMins = DAYS.reduce((s, d) => s + (WORKOUTS.find(w => w.id === plan[d])?.mins || 0), 0)
  const totalKcal = DAYS.reduce((s, d) => s + (WORKOUTS.find(w => w.id === plan[d])?.kcal || 0), 0)

  const templates = [
    { name: '3-Day Starter', plan: { Monday: 'full-body-foundation', Wednesday: 'fat-burn-circuit', Friday: 'dumbbell-home' } },
    { name: '5-Day Muscle Split', plan: { Monday: 'push-day', Tuesday: 'pull-day', Wednesday: 'squat-day', Thursday: 'arms-pump', Friday: 'deadlift-power', Saturday: 'morning-mobility' } },
    { name: 'Home Only Week', plan: { Monday: 'home-bodyweight', Tuesday: 'morning-mobility', Thursday: 'dumbbell-home', Saturday: 'fat-burn-circuit' } },
  ]

  return <main className="wrap section">
    <Breadcrumb items={[<Link key="h" to="/">Home</Link>, 'Weekly plan']} />
    <SectionHead eyebrow="Plan builder" title="Build your week"
      sub="Assign a workout to each day. Your dashboard and streak follow this plan — saved on this device." />
    <div className="stat-row">
      <Card><CardContent><strong>{planned}</strong><span>sessions planned</span></CardContent></Card>
      <Card><CardContent><strong>{totalMins} min</strong><span>training time</span></CardContent></Card>
      <Card><CardContent><strong>~{totalKcal}</strong><span>kcal / week</span></CardContent></Card>
      <Card><CardContent><strong>{7 - planned}</strong><span>rest days</span></CardContent></Card>
    </div>
    <div className="chip-row">
      {templates.map(t => <Button key={t.name} variant="outline" size="sm"
        onClick={() => { setPlan(t.plan); showToast(`${t.name} loaded ✓`) }}>{t.name}</Button>)}
      <Button variant="ghost" size="sm" onClick={() => setPlan({})}>Clear week</Button>
    </div>
    <div className="plan-grid">
      {DAYS.map(day => {
        const w = WORKOUTS.find(x => x.id === plan[day])
        const isToday = day === todayName
        const doneToday = isToday && w && done.some(d => d.id === w.id && d.date === todayKey())
        return <Card key={day} className={isToday ? 'plan-today' : ''}>
          <CardContent>
            <div className="row-between"><strong>{day}</strong>
              {isToday && <Badge>Today</Badge>}{doneToday && <Badge variant="soft">Done ✓</Badge>}</div>
            {w ? <>
              <img className="plan-img" src={w.img} alt={w.title} loading="lazy" />
              <Link to={`/workout/${w.id}`} className="workout-title">{w.title}</Link>
              <div className="meta-row"><span>{w.mins} min</span><span>{w.goal}</span></div>
            </> : <div className="plan-rest">Rest day 🌿<span>Walk, stretch, sleep.</span></div>}
            <Select value={plan[day] || ''} aria-label={`Workout for ${day}`}
              onChange={e => {
                const next = { ...plan }
                if (e.target.value) next[day] = e.target.value; else delete next[day]
                setPlan(next)
              }}>
              <option value="">Rest day</option>
              {WORKOUTS.map(x => <option key={x.id} value={x.id}>{x.title}</option>)}
            </Select>
          </CardContent>
        </Card>
      })}
    </div>
    <Alert title="Coach tip">Three consistent sessions beat six perfect ones you quit. Start with the 3-Day Starter, then add days.</Alert>
  </main>
}

function LineChart({ data, field, unit }) {
  if (data.length < 2) return <p className="muted small">Add at least two entries to see your trend.</p>
  const vals = data.map(d => d[field])
  const min = Math.min(...vals), max = Math.max(...vals), pad = (max - min) * 0.2 || 1
  const W = 560, H = 180
  const pts = data.map((d, i) => [
    30 + i * (W - 60) / (data.length - 1),
    H - 30 - (d[field] - (min - pad)) / ((max + pad) - (min - pad)) * (H - 60),
  ])
  return <div>
    <svg viewBox={`0 0 ${W} ${H}`} className="chart" role="img" aria-label={`${field} trend chart`}>
      <polyline points={pts.map(p => p.join(',')).join(' ')} className="chart-line" />
      {pts.map((p, i) => <g key={i}><circle cx={p[0]} cy={p[1]} r="5" className="chart-dot" />
        <text x={p[0]} y={p[1] - 12} textAnchor="middle" className="chart-text">{data[i][field]}{unit}</text>
        <text x={p[0]} y={H - 8} textAnchor="middle" className="chart-text">{data[i].date.slice(5)}</text></g>)}
    </svg>
  </div>
}

function UnitsToggle() {
  const { units, setUnits } = useStore()
  return <div className="mode-toggle units-toggle" role="tablist" aria-label="Measurement units">
    <button type="button" role="tab" aria-selected={units === 'metric'} className={units === 'metric' ? 'mode-active' : ''}
      onClick={() => setUnits('metric')}>Metric · kg / cm</button>
    <button type="button" role="tab" aria-selected={units === 'imperial'} className={units === 'imperial' ? 'mode-active' : ''}
      onClick={() => setUnits('imperial')}>Imperial · lb / in</button>
  </div>
}

function ProgressPage() {
  const { progress, setProgress, done, streak, showToast, units, fmtWeight, fmtLength } = useStore()
  const [field, setField] = useState('weight')
  const [form, setForm] = useState({ date: todayKey(), weight: '', waist: '', chest: '' })
  const sorted = [...progress].sort((a, b) => a.date.localeCompare(b.date))
  const first = sorted[0], last = sorted[sorted.length - 1]
  const delta = first && last ? (last.weight - first.weight).toFixed(1) : '0.0'

  const add = e => {
    e.preventDefault()
    if (!form.weight) return
    const toKg = v => units === 'imperial' ? Number(v) * KG_PER_LB : Number(v)
    const toCm = v => units === 'imperial' ? Number(v) * CM_PER_IN : Number(v)
    setProgress([...progress.filter(p => p.date !== form.date),
      { date: form.date, weight: +toKg(form.weight).toFixed(1),
        waist: form.waist ? +toCm(form.waist).toFixed(1) : last?.waist || 0,
        chest: form.chest ? +toCm(form.chest).toFixed(1) : last?.chest || 0 }])
    setForm({ date: todayKey(), weight: '', waist: '', chest: '' })
    showToast('Progress saved 📈')
  }

  return <main className="wrap section">
    <Breadcrumb items={[<Link key="h" to="/">Home</Link>, 'Progress']} />
    <SectionHead eyebrow="Progress tracker" title="Proof you’re moving"
      sub="Sample entries are pre-loaded so you can see the charts — add your own and they replace the story." />
    <div className="stat-row">
      <Card><CardContent><strong>{last ? fmtWeight(last.weight) : '—'}</strong><span>current weight</span></CardContent></Card>
      <Card><CardContent><strong>{Number(delta) > 0 ? '+' : ''}{units === 'imperial' ? (delta / KG_PER_LB).toFixed(1) + ' lb' : delta + ' kg'}</strong><span>since first entry</span></CardContent></Card>
      <Card><CardContent><strong>{streak} days</strong><span>workout streak</span></CardContent></Card>
      <Card><CardContent><strong>{done.length}</strong><span>workouts logged</span></CardContent></Card>
    </div>
    <div className="detail-grid">
      <Card>
        <CardHeader><CardTitle>Trend</CardTitle></CardHeader>
        <CardContent>
          <UnitsToggle />
          <Tabs value={field} onChange={setField} tabs={[
            { value: 'weight', label: units === 'imperial' ? 'Weight (lb)' : 'Weight (kg)' },
            { value: 'waist', label: units === 'imperial' ? 'Waist (in)' : 'Waist (cm)' },
            { value: 'chest', label: units === 'imperial' ? 'Chest (in)' : 'Chest (cm)' }]} />
          <LineChart data={sorted.map(p => ({ ...p,
              weight: units === 'imperial' ? +(p.weight / KG_PER_LB).toFixed(1) : p.weight,
              waist: units === 'imperial' ? +(p.waist / CM_PER_IN).toFixed(1) : p.waist,
              chest: units === 'imperial' ? +(p.chest / CM_PER_IN).toFixed(1) : p.chest }))}
            field={field} unit={field === 'weight' ? (units === 'imperial' ? 'lb' : 'kg') : (units === 'imperial' ? 'in' : 'cm')} />
          <Separator />
          <div className="entry-list">
            {[...sorted].reverse().map(p =>
              <div key={p.date} className="entry-row">
                <span>{p.date}</span><span>{fmtWeight(p.weight)}</span><span>Waist {fmtLength(p.waist)}</span><span>Chest {fmtLength(p.chest)}</span>
                <button className="icon-btn" aria-label={`Delete ${p.date}`}
                  onClick={() => setProgress(progress.filter(x => x.date !== p.date))}><Trash2 size={15} /></button>
              </div>)}
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>Log today</CardTitle>
          <CardDescription>Weigh in weekly, same time of day, for a trend you can trust.</CardDescription></CardHeader>
        <CardContent>
          <form onSubmit={add} className="form">
            <div><Label>Date</Label><Input type="date" value={form.date} required
              onChange={e => setForm({ ...form, date: e.target.value })} /></div>
            <div><Label>Weight ({units === 'imperial' ? 'lb' : 'kg'}) *</Label><Input type="number" step="0.1" min={units === 'imperial' ? 66 : 30} max={units === 'imperial' ? 660 : 300} placeholder={units === 'imperial' ? '181' : '82.0'} required
              value={form.weight} onChange={e => setForm({ ...form, weight: e.target.value })} /></div>
            <div><Label>Waist ({units === 'imperial' ? 'in' : 'cm'})</Label><Input type="number" step="0.5" placeholder={units === 'imperial' ? '35' : '89'}
              value={form.waist} onChange={e => setForm({ ...form, waist: e.target.value })} /></div>
            <div><Label>Chest ({units === 'imperial' ? 'in' : 'cm'})</Label><Input type="number" step="0.5" placeholder={units === 'imperial' ? '41' : '103'}
              value={form.chest} onChange={e => setForm({ ...form, chest: e.target.value })} /></div>
            <Button type="submit" className="btn-block"><Plus size={15} /> Save entry</Button>
          </form>
        </CardContent>
      </Card>
    </div>
  </main>
}

function CalculatorPage() {
  const { units } = useStore()
  const [sex, setSex] = useState('male')
  const [age, setAge] = useState(28)
  const [weight, setWeight] = useState(82)
  const [height, setHeight] = useState(178)
  const [activity, setActivity] = useState(1.55)
  const [goal, setGoal] = useState('maintain')
  const bmi = weight / Math.pow(height / 100, 2)
  const bmiCat = bmi < 18.5 ? 'Underweight' : bmi < 25 ? 'Healthy range' : bmi < 30 ? 'Overweight' : 'Obese range'
  const bmr = sex === 'male' ? 10 * weight + 6.25 * height - 5 * age + 5 : 10 * weight + 6.25 * height - 5 * age - 161
  const tdee = Math.round(bmr * activity)
  const target = goal === 'lose' ? tdee - 450 : goal === 'gain' ? tdee + 300 : tdee
  const protein = Math.round(weight * (goal === 'lose' ? 2.2 : 1.8))
  return <main className="wrap section">
    <Breadcrumb items={[<Link key="h" to="/">Home</Link>, 'Calculators']} />
    <SectionHead eyebrow="Calculators" title="Know your numbers" sub="BMI, daily calories (TDEE) and a protein target — estimates to start from, not medical advice." />
    <div className="detail-grid">
      <Card><CardHeader><CardTitle>Your details</CardTitle></CardHeader><CardContent className="form">
        <RadioGroup name="sex" value={sex} onChange={setSex} options={[{ value: 'male', label: 'Male' }, { value: 'female', label: 'Female' }]} />
        <Slider label="Age" value={age} min={14} max={80} unit=" yrs" onChange={setAge} />
        <UnitsToggle />
        {units === 'imperial' ? <>
          <Slider label="Weight" value={Math.round(weight / KG_PER_LB)} min={88} max={353} unit=" lb"
            onChange={lb => setWeight(Math.round(lb * KG_PER_LB))} />
          <Slider label="Height" value={Math.round(height / CM_PER_IN)} min={55} max={83} unit=" in"
            onChange={inch => setHeight(Math.round(inch * CM_PER_IN))} />
          <p className="muted small">= {weight} kg · {height} cm</p>
        </> : <>
          <Slider label="Weight" value={weight} min={40} max={160} unit=" kg" onChange={setWeight} />
          <Slider label="Height" value={height} min={140} max={210} unit=" cm" onChange={setHeight} />
          <p className="muted small">= {Math.round(weight / KG_PER_LB)} lb · {Math.round(height / CM_PER_IN)} in</p>
        </>}
        <div><Label>Activity level</Label>
          <Select value={activity} onChange={e => setActivity(Number(e.target.value))}>
            <option value={1.2}>Sedentary (desk job)</option>
            <option value={1.375}>Light (1–3 sessions / week)</option>
            <option value={1.55}>Moderate (3–5 sessions / week)</option>
            <option value={1.725}>Active (6–7 sessions / week)</option>
            <option value={1.9}>Athlete (2× daily)</option>
          </Select></div>
        <div><Label>Goal</Label>
          <RadioGroup name="goal" value={goal} onChange={setGoal} options={[
            { value: 'lose', label: 'Lose fat' }, { value: 'maintain', label: 'Maintain' }, { value: 'gain', label: 'Build muscle' }]} /></div>
      </CardContent></Card>
      <div className="stack-gap">
        <div className="stat-row stat-2">
          <Card><CardContent><strong>{bmi.toFixed(1)}</strong><span>BMI · {bmiCat}</span>
            <Progress value={Math.min(100, bmi / 40 * 100)} /></CardContent></Card>
          <Card><CardContent><strong>{tdee.toLocaleString()}</strong><span>calories / day to maintain</span></CardContent></Card>
          <Card><CardContent><strong>{target.toLocaleString()}</strong><span>target calories / day</span></CardContent></Card>
          <Card><CardContent><strong>{protein} g</strong><span>protein / day target</span></CardContent></Card>
        </div>
        <Alert title="How to use this">Eat at your target for 2–3 weeks, track weight in the progress tracker, then adjust by 150 kcal based on the trend. A coach does this maths with you weekly on the Coaching plan.</Alert>
        <Link to="/book" className="btn btn-default btn-lg">Get my plan from a coach <ArrowRight size={16} /></Link>
      </div>
    </div>
  </main>
}

function Coaches() {
  return <main className="wrap section">
    <Breadcrumb items={[<Link key="h" to="/">Home</Link>, 'Coaches']} />
    <SectionHead eyebrow="Coaches" title="Meet your coaches" sub="Demo coach profiles from four continents — a live version lists the real team with real booking calendars in your timezone." />
    <div className="grid grid-4">{COACHES.map(c => <CoachCard key={c.id} c={c} />)}</div>
    <div className="cta-band section">
      <div><h2>Not sure who fits your goal?</h2><p>Book a free consultation and we match you.</p></div>
      <Link to="/book" className="btn btn-secondary btn-lg">Free consultation</Link>
    </div>
  </main>
}

function Book() {
  const [params] = useSearchParams()
  const { bookings, setBookings, showToast } = useStore()
  const [form, setForm] = useState({ name: '', email: '', coach: params.get('coach') || 'tunde', date: todayKey(), time: '10:00', timezone: localTimezone(), goal: 'Strength', note: '' })
  const [confirmed, setConfirmed] = useState(null)
  const coach = COACHES.find(c => c.id === form.coach)
  const submit = e => {
    e.preventDefault()
    const ref = 'SF-' + Math.random().toString(36).slice(2, 8).toUpperCase()
    const booking = { ...form, ref, coachName: coach.name, coachTz: coach.tz }
    setBookings([...bookings, booking]); setConfirmed(booking)
    showToast('Consultation booked ✓')
  }
  if (confirmed) return <main className="wrap section narrow">
    <Card><CardContent className="empty">
      <span className="success-mark"><Check size={28} /></span>
      <h2>You’re booked, {confirmed.name.split(' ')[0]} 🎉</h2>
      <p className="muted">Free consultation with {confirmed.coachName} on {confirmed.date} at {confirmed.time} ({confirmed.timezone || localTimezone()}). Reference <strong>{confirmed.ref}</strong>.</p>
      {confirmed.coachTz && confirmed.timezone !== confirmed.coachTz &&
        <p className="small muted">That is {fmtInTz(zonedToUtc(confirmed.date, confirmed.time, confirmed.timezone), confirmed.coachTz)} for your coach ({confirmed.coachTz}).</p>}
      <p className="small muted">Demo booking — saved on this device only. A live version sends email + WhatsApp confirmation and a calendar invite.</p>
      <div className="row-gap center">
        <Link to="/dashboard" className="btn btn-default">Go to dashboard</Link>
        <Button variant="outline" onClick={() => setConfirmed(null)}>Book another</Button>
      </div>
    </CardContent></Card>
  </main>
  return <main className="wrap section">
    <Breadcrumb items={[<Link key="h" to="/">Home</Link>, 'Book free consultation']} />
    <SectionHead eyebrow="Free consultation" title="20 minutes. A real plan." sub="Tell us your goal — leave with a recommended program whether you join or not." />
    <div className="detail-grid">
      <Card><CardContent>
        <form onSubmit={submit} className="form">
          <div><Label>Your name *</Label><Input required placeholder="e.g. Adaeze O." value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></div>
          <div><Label>Email *</Label><Input required type="email" placeholder="you@example.com" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} /></div>
          <div><Label>Coach</Label><Select value={form.coach} onChange={e => setForm({ ...form, coach: e.target.value })}>
            {COACHES.map(c => <option key={c.id} value={c.id}>{c.name} — {c.role}</option>)}</Select></div>
          <div className="form-2">
            <div><Label>Date</Label><Input type="date" required value={form.date} min={todayKey()} onChange={e => setForm({ ...form, date: e.target.value })} /></div>
            <div><Label>Time (your timezone)</Label><Select value={form.time} onChange={e => setForm({ ...form, time: e.target.value })}>
              {['07:00','09:00','10:00','12:00','15:00','17:00','18:30','20:00'].map(t => <option key={t}>{t}</option>)}</Select></div>
          </div>
          <div><Label>Your timezone</Label>
            <Select value={form.timezone} onChange={e => setForm({ ...form, timezone: e.target.value })}>
              {[...new Set([form.timezone, ...TIMEZONES])].map(tz => <option key={tz} value={tz}>{tz.replace(/_/g, ' ')}</option>)}
            </Select>
            {coach?.tz && form.timezone !== coach.tz &&
              <p className="muted small">That is {fmtInTz(zonedToUtc(form.date, form.time, form.timezone), coach.tz)} for {coach.name} ({coach.tz.replace(/_/g, ' ')}).</p>}
          </div>
          <div><Label>Main goal</Label>
            <RadioGroup name="bgoal" value={form.goal} onChange={v => setForm({ ...form, goal: v })}
              options={GOALS.slice(1).map(g => ({ value: g, label: g }))} /></div>
          <div><Label>Anything we should know?</Label>
            <Textarea rows={3} placeholder="Injuries, schedule, equipment at home…" value={form.note} onChange={e => setForm({ ...form, note: e.target.value })} /></div>
          <Button type="submit" className="btn-block btn-lg">Book my free consultation</Button>
          <p className="small muted center">Demo form — nothing is sent or charged.</p>
        </form>
      </CardContent></Card>
      <aside className="detail-side">
        <CoachCard c={coach} />
        <Alert title="Worldwide friendly">Coaches span four continents — pick a time in your timezone and we show the coach’s local time before you book.</Alert>
      </aside>
    </div>
  </main>
}

function Pricing() {
  const { money, currency, hasEntitlement } = useStore()
  const [yearly, setYearly] = useState(false)
  const [chosen, setChosen] = useState(null)
  return <main className="wrap section">
    <Breadcrumb items={[<Link key="h" to="/">Home</Link>, 'Membership']} />
    <SectionHead eyebrow="Membership" title="Simple pricing, your currency"
      sub={`Shown in ${currency} (approximate rates); Paystack charges in naira (₦). Yearly = 2 months free. Membership unlocks every premium program and workout, worldwide.`} />
    <div className="center"><Switch label="Yearly billing (2 months free)" checked={yearly} onChange={setYearly} /></div>
    <div className="grid grid-3 section">
      {PLANS.map(p => {
        const price = yearly ? p.monthly * 10 : p.monthly
        return <Card key={p.id} className={p.tag ? 'plan-featured' : ''}>
          <CardContent>
            {p.tag && <Badge>{p.tag}</Badge>}
            <CardTitle>{p.name}</CardTitle>
            <CardDescription>{p.blurb}</CardDescription>
            <div className="big-price">{money(price)}<span className="muted small"> / {yearly ? 'year' : 'month'}</span></div>
            <ul className="check-list">{p.features.map(f => <li key={f}><Check size={15} /> {f}</li>)}</ul>
            {hasEntitlement(`plan:${p.id}-${yearly ? 'yearly' : 'monthly'}`)
              ? <Button variant="outline" className="btn-block" disabled>⭐ {p.name} active</Button>
              : <Button variant={p.tag ? 'default' : 'outline'} className="btn-block" onClick={() => setChosen(p)}>
                  <Lock size={15} /> Unlock with {p.name}</Button>}
          </CardContent></Card>
      })}
    </div>
    <Alert title="Pay with Paystack">Card, bank transfer or USSD in naira. Payment is verified server-side before anything unlocks, and your access is saved to your account for restore on any device.</Alert>
    <section className="section">
      <SectionHead eyebrow="FAQ" title="Questions, answered" />
      <Accordion items={FAQS} />
    </section>
    <CheckoutDialog item={chosen ? { key: `plan:${chosen.id}-${yearly ? 'yearly' : 'monthly'}`, title: `${chosen.name} membership (${yearly ? 'yearly' : 'monthly'})`, priceUsd: yearly ? chosen.monthly * 10 : chosen.monthly, blurb: `${chosen.blurb} Unlocks every premium program and workout.` } : null}
      onClose={() => setChosen(null)} />
  </main>
}

function Dashboard() {
  const { plan, done, streak, bookings, progress, favs, authUser, fmtWeight } = useStore()
  const todayName = DAYS[(new Date().getDay() + 6) % 7]
  const todayWorkout = WORKOUTS.find(w => w.id === plan[todayName])
  const weekDone = done.filter(d => (Date.now() - new Date(d.date)) / 864e5 < 7)
  const planned = DAYS.filter(d => plan[d]).length
  const lastWeight = [...progress].sort((a, b) => a.date.localeCompare(b.date)).pop()
  const nextBooking = bookings[bookings.length - 1]
  return <main className="wrap section">
    <Breadcrumb items={[<Link key="h" to="/">Home</Link>, 'Dashboard']} />
    <SectionHead eyebrow="Dashboard" title="Your week at a glance" sub="Everything here is saved on this device — log a workout and watch it move." />
    {!authUser && <Alert title="Sample dashboard">You’re viewing sample data. <Link to="/account" className="inline-link">Sign in</Link> to sync your own progress, bookings and favourites across devices.</Alert>}
    {done.length === 0 && <Card className="onboarding-card"><CardContent>
      <h3>👋 Pick your first workout</h3>
      <p className="muted">No streak yet — that’s fine, every streak starts at day 1. Start with a beginner-friendly session and this dashboard comes alive.</p>
      <div className="row-gap">
        <Link to="/workout/full-body-foundation" className="btn btn-default"><Play size={15} /> Full Body Foundation · 45 min</Link>
        <Link to="/workouts" className="btn btn-outline">Browse all workouts</Link>
        <Link to="/plan" className="btn btn-outline">Build my week</Link>
      </div></CardContent></Card>}
    <div className="stat-row">
      <Card><CardContent><strong>{streak} days</strong><span>current streak 🔥</span></CardContent></Card>
      <Card><CardContent><strong>{weekDone.length}/{planned || 4}</strong><span>sessions this week</span></CardContent></Card>
      <Card><CardContent><strong>{lastWeight ? fmtWeight(lastWeight.weight) : '—'}</strong><span>latest weight</span></CardContent></Card>
      <Card><CardContent><strong>{favs.length}</strong><span>saved workouts</span></CardContent></Card>
    </div>
    <div className="detail-grid">
      <Card><CardHeader><CardTitle>Today · {todayName}</CardTitle>
        <CardDescription>{todayWorkout ? todayWorkout.title : 'Rest day on your plan.'}</CardDescription></CardHeader>
        <CardContent className="hero-metrics">
          <Ring value={planned ? weekDone.length / planned * 100 : 0} label={`${weekDone.length}/${planned || 0}`} sub="weekly goal" />
          <div className="metric-stack">
            <div className="metric"><Clock size={18} /><div><strong>{todayWorkout ? todayWorkout.mins + ' min' : '—'}</strong><span>today’s session</span></div></div>
            <div className="metric"><Flame size={18} /><div><strong>{todayWorkout ? '~' + todayWorkout.kcal + ' kcal' : '—'}</strong><span>estimated burn</span></div></div>
            <div className="metric"><CalendarDays size={18} /><div><strong>{planned} sessions</strong><span>planned this week</span></div></div>
          </div>
        </CardContent>
        <CardFooter>{todayWorkout
          ? <Link to={`/workout/${todayWorkout.id}`} className="btn btn-default btn-block"><Play size={16} /> Start today’s workout</Link>
          : <Link to="/plan" className="btn btn-default btn-block">Plan my week</Link>}</CardFooter>
      </Card>
      <div className="stack-gap">
        <Card><CardHeader><CardTitle>Next coach session</CardTitle></CardHeader><CardContent>
          {nextBooking
            ? <p>{nextBooking.coachName}<br /><span className="muted">{nextBooking.date} at {nextBooking.time}{nextBooking.timezone ? ` (${nextBooking.timezone})` : ''} · Ref {nextBooking.ref}</span></p>
            : <p className="muted">No session booked yet.</p>}
          <Link to="/book" className="btn btn-outline btn-block">Book free consultation</Link>
        </CardContent></Card>
        <Card><CardHeader><CardTitle>Recent activity</CardTitle></CardHeader><CardContent>
          {done.length ? <div className="entry-list">{[...done].reverse().slice(0, 5).map((d, i) =>
            <div key={i} className="entry-row"><span>{WORKOUTS.find(w => w.id === d.id)?.title || d.id}</span><span className="muted">{d.date}</span></div>)}</div>
            : <p className="muted small">No workouts logged yet — finish one from the library and it lands here.</p>}
        </CardContent></Card>
        <div className="chip-row">
          <Link to="/progress" className="btn btn-outline btn-sm">Log progress</Link>
          <Link to="/calculator" className="btn btn-outline btn-sm">BMI / calories</Link>
          <Link to="/pricing" className="btn btn-outline btn-sm">Membership</Link>
          <Link to="/account" className="btn btn-outline btn-sm">My account</Link>
        </div>
      </div>
    </div>
  </main>
}

const GoogleLogo = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
    <path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z" />
    <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
    <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
    <path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.3-2.3 4.3-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z" />
  </svg>
)

function Account() {
  const { showToast, authUser, entitlements } = useStore()
  const [user, setUser] = useState(() => load('sf-user', null))
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [busy, setBusy] = useState(false)
  const [mode, setMode] = useState('in') // 'in' | 'up'
  const [showPw, setShowPw] = useState(false)
  // Returning from Google OAuth: surface errors friendly, greet on success,
  // and clean the token/error hash out of the URL. Session itself is picked
  // up by supabase-js (detectSessionInUrl) + onAuthStateChange in the store.
  useEffect(() => {
    if (!window.location.hash.includes('access_token') && !window.location.hash.includes('error')) return
    const params = new URLSearchParams(window.location.hash.slice(1))
    if (params.get('error')) {
      showToast('Google sign-in did not complete — try again, or use email & password below.')
    } else if (params.get('access_token')) {
      showToast('Signed in with Google ✓ Progress, bookings & favourites now sync ☁️')
    }
    window.history.replaceState(null, '', window.location.pathname)
  }, [])
  const signIn = e => {
    e.preventDefault()
    const u = { name: form.name || 'StackFit Member', email: form.email }
    save('sf-user', u); setUser(u); showToast('Signed in (demo) ✓')
  }
  const cloudAuth = async mode => {
    setBusy(true)
    try {
      const fn = mode === 'up' ? 'signUp' : 'signInWithPassword'
      const { data, error } = await supabase.auth[fn]({ email: form.email, password: form.password })
      if (error) throw error
      showToast(mode === 'up' && !data.session
        ? 'Check your email to confirm your account 📩'
        : 'Signed in — progress, bookings & favourites now sync ☁️')
    } catch (err) { showToast(err.message || 'Sign-in failed') }
    setBusy(false)
  }
  const forgotPassword = async () => {
    if (!form.email) { showToast('Enter your email above first, then tap Forgot password.'); return }
    setBusy(true)
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(form.email, {
        redirectTo: window.location.origin + '/account',
      })
      if (error) throw error
      showToast('Password reset email sent — check your inbox 📩')
    } catch (err) { showToast(err.message || 'Could not send reset email') }
    setBusy(false)
  }
  const googleAuth = async () => {
    setBusy(true)
    try {
      if (!(await googleAuthEnabled())) {
        showToast('Google sign-in is not switched on yet — use email & password for now.')
        setBusy(false)
        return
      }
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: window.location.origin + '/account' },
      })
      if (error) throw error
      // Browser redirects to Google; session returns to /account.
    } catch (err) {
      showToast('Google sign-in is not available yet — use email & password for now.')
      setBusy(false)
    }
  }
  const signedIn = supabaseConfigured ? authUser : user
  const meta = signedIn?.user_metadata || {}
  const displayName = meta.full_name || meta.name || signedIn?.name || signedIn?.email
  const avatarUrl = meta.avatar_url || meta.picture
  const provider = signedIn?.app_metadata?.provider
  return <main className="wrap section">
    <Breadcrumb items={[<Link key="h" to="/">Home</Link>, 'Account']} />
    <div className="account-grid">
      <div className="account-copy">
        <SectionHead eyebrow="Account"
          title={signedIn ? 'Welcome back' : mode === 'up' ? 'Create your account' : 'Sign in'}
          sub={supabaseConfigured
            ? 'One account for your training — on every device.'
            : 'Demo account — stored only in your browser.'} />
        <ul className="check-list benefit-list">
          <li><Check size={17} /> Progress, streaks & measurements sync across phone and laptop</li>
          <li><Check size={17} /> Coach bookings and favourites saved to your account</li>
          <li><Check size={17} /> Pick up your weekly plan exactly where you left it</li>
          <li><Check size={17} /> Free consultation booking in under a minute</li>
        </ul>
        <p className="muted small">Concept demo by IFE STACK — premium content unlocks with Paystack payment.</p>
      </div>
      <Card className="account-card"><CardContent>
      {signedIn ? <div className="form">
        <div className="row-gap"><Avatar src={avatarUrl} name={displayName} size={52} />
          <div><strong>{displayName}</strong>
          <div className="muted small">{supabaseConfigured
            ? `${signedIn.email} · ☁️ Synced${provider === 'google' ? ' · Google' : ''}`
            : signedIn.email}</div></div></div>
        <Separator />
        <div>
          <strong>Your purchases</strong>
          {entitlements.length ? <div className="entry-list">{entitlements.map(e =>
            <div key={e.key} className="entry-row"><span>⭐ {e.key.replace('program:', 'Program · ').replace('plan:', 'Membership · ')}</span>
            <span className="muted small">{e.amountKobo ? `₦${(e.amountKobo / 100).toLocaleString()} · ` : 'Free · '}{e.reference}</span></div>)}</div>
            : <p className="muted small">No purchases yet. Premium content you pay for is saved here and restored when you sign in.</p>}
          <p className="muted small">Restore purchases: sign in with the same account on any device — access returns automatically.</p>
        </div>
        <Separator />
        <div className="chip-row">
          <Link to="/dashboard" className="btn btn-default btn-sm">Dashboard</Link>
          <Link to="/plan" className="btn btn-outline btn-sm">My plan</Link>
          <Link to="/progress" className="btn btn-outline btn-sm">Progress</Link>
          <InstallApp />
        </div>
        <Button variant="ghost" onClick={async () => {
          if (supabaseConfigured) await supabase.auth.signOut()
          save('sf-user', null); setUser(null); showToast('Signed out')
        }}><LogOut size={15} /> Sign out</Button>
      </div> : supabaseConfigured ? <form className="form" onSubmit={e => { e.preventDefault(); cloudAuth(mode) }}>
        <div className="mode-toggle" role="tablist" aria-label="Sign in or create account">
          <button type="button" role="tab" aria-selected={mode === 'in'} className={mode === 'in' ? 'mode-active' : ''} onClick={() => setMode('in')}>Sign in</button>
          <button type="button" role="tab" aria-selected={mode === 'up'} className={mode === 'up' ? 'mode-active' : ''} onClick={() => setMode('up')}>Create account</button>
        </div>
        <Button type="button" variant="outline" className="btn-block btn-lg" disabled={busy} onClick={googleAuth}>
          <GoogleLogo /> Continue with Google
        </Button>
        <div className="auth-divider"><span>or with email</span></div>
        <div><Label>Email</Label><Input required type="email" autoComplete="email" placeholder="you@example.com" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} /></div>
        <div><Label>Password</Label>
          <div className="pw-wrap">
            <Input required type={showPw ? 'text' : 'password'} minLength={6}
              autoComplete={mode === 'up' ? 'new-password' : 'current-password'}
              placeholder={mode === 'up' ? 'Choose a password (6+ characters)' : 'Your password'}
              value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} />
            <button type="button" className="pw-toggle" aria-label={showPw ? 'Hide password' : 'Show password'}
              onClick={() => setShowPw(!showPw)}>{showPw ? <EyeOff size={18} /> : <Eye size={18} />}</button>
          </div>
          {mode === 'up' && <p className="muted small pw-hint">At least 6 characters. You’ll confirm by email.</p>}
        </div>
        <Button type="submit" className="btn-block btn-lg" disabled={busy}>
          <Cloud size={16} /> {busy ? 'Please wait…' : mode === 'up' ? 'Create account' : 'Sign in'}</Button>
        {mode === 'in' && <button type="button" className="link-btn" disabled={busy} onClick={forgotPassword}>Forgot password?</button>}
        <p className="small muted center">{mode === 'in'
          ? <>New here? <button type="button" className="link-btn inline" onClick={() => setMode('up')}>Create an account</button></>
          : <>Already have an account? <button type="button" className="link-btn inline" onClick={() => setMode('in')}>Sign in</button></>}</p>
      </form> : <form onSubmit={signIn} className="form">
        <div><Label>Name</Label><Input required placeholder="Your name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></div>
        <div><Label>Email</Label><Input required type="email" placeholder="you@example.com" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} /></div>
        <Button type="submit" className="btn-block btn-lg">Sign in (demo)</Button>
        <p className="small muted center">No password needed in this concept demo.</p>
      </form>}
      </CardContent></Card>
    </div>
  </main>
}

function NotFound() {
  return <main className="wrap section narrow"><Card><CardContent className="empty">
    <Dumbbell size={32} /><h2>404 — this set does not exist</h2>
    <p className="muted">The page you want is not in the program.</p>
    <Link to="/" className="btn btn-default">Back home</Link>
  </CardContent></Card></main>
}

export default function App() {
  return <StoreProvider>
    <ScrollToTop />
    <Header />
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/programs" element={<Programs />} />
      <Route path="/program/:id" element={<ProgramDetail />} />
      <Route path="/workouts" element={<Workouts />} />
      <Route path="/workout/:id" element={<WorkoutDetail />} />
      <Route path="/plan" element={<Plan />} />
      <Route path="/progress" element={<ProgressPage />} />
      <Route path="/calculator" element={<CalculatorPage />} />
      <Route path="/coaches" element={<Coaches />} />
      <Route path="/book" element={<Book />} />
      <Route path="/pricing" element={<Pricing />} />
      <Route path="/dashboard" element={<Dashboard />} />
      <Route path="/account" element={<Account />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
    <Footer />
    <TabBar />
  </StoreProvider>
}
