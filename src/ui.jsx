import { useEffect } from 'react'
import { pct } from './calculos'

export function Modal({ titulo, onCerrar, children, pie, ancho }) {
  useEffect(() => {
    const k = (e) => e.key === 'Escape' && onCerrar()
    window.addEventListener('keydown', k)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', k)
      document.body.style.overflow = ''
    }
  }, [onCerrar])
  return (
    <div className="fondo-modal" onMouseDown={(e) => e.target === e.currentTarget && onCerrar()}>
      <div className={'modal' + (ancho ? ' ancho' : '')} role="dialog" aria-label={titulo}>
        <header>
          <h2>{titulo}</h2>
          <button className="cerrar" onClick={onCerrar} aria-label="Cerrar">×</button>
        </header>
        <div className="cuerpo">{children}</div>
        {pie && <footer>{pie}</footer>}
      </div>
    </div>
  )
}

export function Campo({ etiqueta, ayuda, children, ancho }) {
  return (
    <label className={'campo' + (ancho ? ' ' + ancho : '')}>
      <span>{etiqueta}</span>
      {children}
      {ayuda && <small>{ayuda}</small>}
    </label>
  )
}

export function Texto({ valor, onCambio, ...p }) {
  return <input value={valor ?? ''} onChange={(e) => onCambio(e.target.value)} {...p} />
}

export function Numero({ valor, onCambio, ...p }) {
  return <input inputMode="decimal" value={valor ?? ''} onChange={(e) => onCambio(e.target.value.replace(/[^\d.,-]/g, ''))} {...p} />
}

export function Selector({ valor, onCambio, opciones, vacio }) {
  return (
    <select value={valor ?? ''} onChange={(e) => onCambio(e.target.value)}>
      {vacio !== undefined && <option value="">{vacio}</option>}
      {opciones.map((o) => (typeof o === 'string' ? { v: o, t: o } : o)).map((o) => (
        <option key={o.v} value={o.v}>{o.t}</option>
      ))}
    </select>
  )
}

export function Vacio({ icono = '🧶', titulo, texto, children }) {
  return (
    <div className="vacio">
      <div className="icono">{icono}</div>
      <h3>{titulo}</h3>
      {texto && <p>{texto}</p>}
      {children}
    </div>
  )
}

const TEXTO_ESTADO = { ok: '', bajo: 'margen bajo', perdida: 'pierde dinero' }
export function ChipMargen({ margen, estado }) {
  return (
    <span className={'chip margen-' + estado} title={TEXTO_ESTADO[estado] || 'margen'}>
      {pct(margen)}{estado !== 'ok' && ' · ' + TEXTO_ESTADO[estado]}
    </span>
  )
}

export function Tarjeta({ titulo, valor, detalle, tono }) {
  return (
    <div className={'tarjeta-kpi' + (tono ? ' ' + tono : '')}>
      <span>{titulo}</span>
      <strong>{valor}</strong>
      {detalle && <small>{detalle}</small>}
    </div>
  )
}

export function confirmar(texto) {
  return window.confirm(texto)
}
