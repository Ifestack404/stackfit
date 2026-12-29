import React, { useState } from 'react'
import { ChevronDown, X } from 'lucide-react'

export const Button = ({ variant = 'default', size = '', className = '', ...p }) =>
  <button className={`btn btn-${variant} ${size ? 'btn-' + size : ''} ${className}`} {...p} />
export const Badge = ({ variant = 'default', className = '', ...p }) =>
  <span className={`badge badge-${variant} ${className}`} {...p} />
export const Card = ({ className = '', ...p }) => <div className={`card ${className}`} {...p} />
export const CardHeader = ({ className = '', ...p }) => <div className={`card-h ${className}`} {...p} />
export const CardTitle = ({ className = '', ...p }) => <h3 className={`card-t ${className}`} {...p} />
export const CardDescription = ({ className = '', ...p }) => <p className={`card-d ${className}`} {...p} />
export const CardContent = ({ className = '', ...p }) => <div className={`card-c ${className}`} {...p} />
export const CardFooter = ({ className = '', ...p }) => <div className={`card-f ${className}`} {...p} />
export const Input = ({ className = '', ...p }) => <input className={`input ${className}`} {...p} />
export const Textarea = ({ className = '', ...p }) => <textarea className={`input textarea ${className}`} {...p} />
export const Label = ({ className = '', ...p }) => <label className={`label ${className}`} {...p} />
export const Separator = () => <hr className="separator" />
export const Skeleton = ({ className = '', style }) => <div className={`skeleton ${className}`} style={style} />
export const Avatar = ({ src, name, size = 44 }) =>
  src ? <img className="avatar" src={src} alt={name || ''} style={{ width: size, height: size }} />
      : <span className="avatar avatar-fallback" style={{ width: size, height: size }}>{(name || '?').split(' ').map(w => w[0]).slice(0, 2).join('')}</span>
export const Progress = ({ value = 0, className = '' }) =>
  <div className={`progress ${className}`} role="progressbar" aria-valuenow={Math.round(value)} aria-valuemin="0" aria-valuemax="100">
    <div className="progress-bar" style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
  </div>
export const Alert = ({ title, children, variant = 'default' }) =>
  <div className={`alert alert-${variant}`} role="alert">{title && <strong>{title}</strong>}<div>{children}</div></div>

export function Tabs({ tabs, value, onChange }) {
  return <div className="tabs" role="tablist">{tabs.map(t =>
    <button key={t.value} role="tab" aria-selected={value === t.value}
      className={`tab ${value === t.value ? 'tab-active' : ''}`} onClick={() => onChange(t.value)}>{t.label}</button>)}
  </div>
}

export function Accordion({ items }) {
  const [open, setOpen] = useState(0)
  return <div className="accordion">{items.map((it, i) =>
    <div key={i} className="acc-item">
      <button className="acc-trigger" aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)}>
        {it.title}<ChevronDown size={18} className={open === i ? 'rot' : ''} />
      </button>
      {open === i && <div className="acc-content">{it.content}</div>}
    </div>)}
  </div>
}

export function Dialog({ open, onClose, title, children }) {
  if (!open) return null
  return <div className="dialog-overlay" onClick={onClose}>
    <div className="dialog" role="dialog" aria-modal="true" aria-label={title} onClick={e => e.stopPropagation()}>
      <div className="dialog-h"><h3>{title}</h3>
        <button className="icon-btn" onClick={onClose} aria-label="Close"><X size={18} /></button></div>
      {children}
    </div>
  </div>
}

export const Checkbox = ({ checked, onChange, label }) =>
  <label className="check-row"><input type="checkbox" checked={checked} onChange={e => onChange(e.target.checked)} /><span>{label}</span></label>

export const RadioGroup = ({ options, value, onChange, name }) =>
  <div className="radio-group">{options.map(o =>
    <label key={o.value} className={`radio-pill ${value === o.value ? 'radio-active' : ''}`}>
      <input type="radio" name={name} value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} />{o.label}
    </label>)}
  </div>

export const Switch = ({ checked, onChange, label }) =>
  <label className="switch-row"><span>{label}</span>
    <button type="button" role="switch" aria-checked={checked} className={`switch ${checked ? 'switch-on' : ''}`}
      onClick={() => onChange(!checked)}><span className="switch-thumb" /></button>
  </label>

export const Select = ({ className = '', ...p }) => <select className={`input select ${className}`} {...p} />

export function Slider({ label, value, min, max, step = 1, unit = '', onChange }) {
  return <div className="slider-row">
    <div className="slider-head"><Label>{label}</Label><strong>{value}{unit}</strong></div>
    <input type="range" min={min} max={max} step={step} value={value} onChange={e => onChange(Number(e.target.value))} />
  </div>
}

export const Breadcrumb = ({ items }) =>
  <nav className="breadcrumb" aria-label="Breadcrumb">{items.map((it, i) =>
    <span key={i}>{i > 0 && <span className="crumb-sep">/</span>}{it}</span>)}</nav>

export function Toast({ toast }) {
  if (!toast) return null
  return <div className="toast" role="status">{toast}</div>
}
