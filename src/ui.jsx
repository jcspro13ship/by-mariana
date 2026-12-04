import { useEffect, useMemo } from 'react'
import { pct } from './calculos'

let modalesAbiertos = 0

export function Modal({ titulo, onCerrar, children, pie, ancho }) {
  useEffect(() => {
    const k = (e) => e.key === 'Escape' && onCerrar()
    window.addEventListener('keydown', k)
    document.body.style.overflow = 'hidden'
    modalesAbiertos++
    return () => {
      window.removeEventListener('keydown', k)
      if (--modalesAbiertos === 0) document.body.style.overflow = ''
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

// Ventana "Tu PDF está listo": botones directos (enlaces reales) para que el navegador
// del celular no bloquee la descarga ni WhatsApp después de guardar en el Sheet.
export function PdfListo({ archivo, texto, telefono, onCerrar }) {
  const { url, file } = useMemo(() => {
    const blob = archivo.doc.output('blob')
    return { url: URL.createObjectURL(blob), file: new File([blob], archivo.nombre, { type: 'application/pdf' }) }
  }, [archivo])
  useEffect(() => () => URL.revokeObjectURL(url), [url])
  let puedeCompartir = false
  try { puedeCompartir = !!(navigator.canShare && navigator.canShare({ files: [file] })) } catch { /* no soportado */ }
  const compartir = () => navigator.share({ files: [file] }).catch(() => {})
  const wa = texto ? `https://wa.me/${telefono || ''}?text=${encodeURIComponent(texto)}` : ''
  return (
    <Modal titulo="Tu PDF está listo" onCerrar={onCerrar}>
      <p className="nota-pdf">{archivo.nombre}</p>
      <div className="botones-columna">
        {puedeCompartir && <button className="boton whatsapp" onClick={compartir}>Compartir el PDF (WhatsApp, correo…)</button>}
        <a className={'boton' + (puedeCompartir ? '' : ' primario')} href={url} download={archivo.nombre}>Descargar PDF</a>
        <a className="boton" href={url} target="_blank" rel="noreferrer">Ver PDF</a>
        {wa && <a className={'boton' + (puedeCompartir ? '' : ' whatsapp')} href={wa} target="_blank" rel="noreferrer">Abrir WhatsApp con el mensaje</a>}
      </div>
      {wa && <small className="ayuda-pdf">{puedeCompartir ? 'Con "Compartir" eliges WhatsApp y el chat; el PDF va adjunto.' : 'Descarga el PDF, abre el chat y adjúntalo con el clip 📎.'}</small>}
    </Modal>
  )
}
