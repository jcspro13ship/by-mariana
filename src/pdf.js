// PDF de cotizaciones y listas de precios con jsPDF.
import { jsPDF } from 'jspdf'
import { totales, precios, pesos, num, fechaLarga, sumarDias, hoy, nombreTipo } from './calculos'

const VINO = [92, 26, 69]
const ROSA = [232, 98, 143]
const LILA = [139, 108, 201]
const FONDO = [253, 238, 244]
const GRIS = [110, 100, 110]

let logoCache = null
function logo() {
  if (logoCache) return logoCache
  // El logo se carga una vez desde public/logo.jpg (ya está en caché del navegador).
  const img = new Image()
  img.src = './logo.jpg'
  logoCache = img
  return img
}
logo()

function encabezado(doc, config, titulo, subtitulo) {
  const W = doc.internal.pageSize.getWidth()
  doc.setFillColor(...FONDO)
  doc.rect(0, 0, W, 42, 'F')
  const img = logo()
  if (img.complete && img.naturalWidth) doc.addImage(img, 'JPEG', 12, 3, 36, 36)
  doc.setTextColor(...VINO)
  doc.setFont('times', 'bolditalic')
  doc.setFontSize(20)
  doc.text(config.negocio || 'By Mariana Crochet', 52, 16)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9)
  doc.setTextColor(...GRIS)
  const datos = [
    [config.responsable, config.documento ? 'CC/NIT ' + config.documento : ''].filter(Boolean).join(' · '),
    [config.telefono ? 'WhatsApp ' + config.telefono : '', config.instagram, config.ciudad].filter(Boolean).join(' · '),
  ].filter(Boolean)
  datos.forEach((t, i) => doc.text(t, 52, 23 + i * 5))
  doc.setTextColor(...LILA)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(13)
  doc.text(titulo, W - 12, 16, { align: 'right' })
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9)
  doc.setTextColor(...GRIS)
  ;(Array.isArray(subtitulo) ? subtitulo : [subtitulo]).forEach((t, i) => doc.text(t, W - 12, 23 + i * 5, { align: 'right' }))
  return 52
}

function pie(doc, config) {
  const W = doc.internal.pageSize.getWidth()
  const H = doc.internal.pageSize.getHeight()
  doc.setDrawColor(...ROSA)
  doc.setLineDashPattern([1.5, 1.5], 0)
  doc.line(12, H - 14, W - 12, H - 14)
  doc.setLineDashPattern([], 0)
  doc.setFontSize(8)
  doc.setTextColor(...GRIS)
  doc.text(`${config.negocio || 'By Mariana Crochet'} · Hecho a mano con amor`, W / 2, H - 9, { align: 'center' })
}

function cabeceraTabla(doc, y, cols) {
  const W = doc.internal.pageSize.getWidth()
  doc.setFillColor(...VINO)
  doc.rect(12, y, W - 24, 8, 'F')
  doc.setTextColor(255, 255, 255)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(9)
  for (const c of cols) doc.text(c.t, c.x, y + 5.5, { align: c.a || 'left' })
  return y + 8
}

export function pdfCotizacion(config, cot) {
  const doc = new jsPDF({ unit: 'mm', format: 'letter' })
  const W = doc.internal.pageSize.getWidth()
  const H = doc.internal.pageSize.getHeight()
  const vence = sumarDias(cot.fecha, cot.validez_dias || config.cotizacion_validez)
  let y = encabezado(doc, config, `COTIZACIÓN ${cot.numero || ''}`, [fechaLarga(cot.fecha), 'Válida hasta el ' + fechaLarga(vence)])

  doc.setTextColor(...VINO)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(10)
  doc.text('Para:', 12, y)
  doc.setFont('helvetica', 'normal')
  doc.text([cot.cliente || 'Cliente', cot.telefono].filter(Boolean).join(' · '), 25, y)
  y += 8

  const cols = [
    { t: 'Producto', x: 15 },
    { t: 'Cant.', x: 132, a: 'right' },
    { t: 'Precio c/u', x: 165, a: 'right' },
    { t: 'Total', x: W - 15, a: 'right' },
  ]
  y = cabeceraTabla(doc, y, cols)
  doc.setFontSize(10)
  ;(cot.items || []).forEach((it, i) => {
    const lineas = doc.splitTextToSize(it.nombre || '', 105)
    const nota = it.nota ? doc.splitTextToSize(it.nota, 105) : []
    const alto = 4 + lineas.length * 5 + nota.length * 4.2 + 1
    if (y + alto > H - 60) {
      pie(doc, config)
      doc.addPage()
      y = cabeceraTabla(doc, 15, cols)
    }
    if (i % 2) {
      doc.setFillColor(...FONDO)
      doc.rect(12, y, W - 24, alto, 'F')
    }
    doc.setTextColor(40, 30, 40)
    doc.setFont('helvetica', 'normal')
    doc.text(lineas, 15, y + 5.5)
    doc.text(String(num(it.cantidad)), 132, y + 5.5, { align: 'right' })
    doc.text(pesos(it.precio), 165, y + 5.5, { align: 'right' })
    doc.text(pesos(num(it.cantidad) * num(it.precio)), W - 15, y + 5.5, { align: 'right' })
    if (nota.length) {
      doc.setFontSize(8.5)
      doc.setTextColor(...GRIS)
      doc.text(nota, 15, y + 5.5 + lineas.length * 5)
      doc.setFontSize(10)
    }
    y += alto
  })

  const t = totales(cot)
  y += 4
  const fila = (etq, val, fuerte) => {
    doc.setFont('helvetica', fuerte ? 'bold' : 'normal')
    doc.setFontSize(fuerte ? 12 : 10)
    doc.setTextColor(...(fuerte ? VINO : [40, 30, 40]))
    doc.text(etq, 150, y, { align: 'right' })
    doc.text(val, W - 15, y, { align: 'right' })
    y += fuerte ? 8 : 6
  }
  fila('Subtotal', pesos(t.subtotal))
  if (t.descuento) fila('Descuento', '-' + pesos(t.descuento))
  if (t.envio) fila('Envío', pesos(t.envio))
  doc.setDrawColor(...ROSA)
  doc.line(110, y - 3, W - 12, y - 3)
  y += 2
  fila('TOTAL', pesos(t.total), true)

  y += 4
  const bloque = (titulo, texto) => {
    if (!texto) return
    const l = doc.splitTextToSize(texto, W - 24)
    if (y + 6 + l.length * 4.5 > H - 18) {
      pie(doc, config)
      doc.addPage()
      y = 20
    }
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(9.5)
    doc.setTextColor(...LILA)
    doc.text(titulo, 12, y)
    doc.setFont('helvetica', 'normal')
    doc.setTextColor(...GRIS)
    doc.text(l, 12, y + 5)
    y += 8 + l.length * 4.5
  }
  bloque('Notas', cot.notas)
  bloque('Tiempo de entrega', config.tiempo_entrega)
  bloque('Condiciones', config.condiciones)
  pie(doc, config)
  return { doc, nombre: `Cotizacion ${cot.numero || ''} ${cot.cliente || ''}.pdf`.replace(/\s+/g, ' ').trim() }
}

export function pdfListaPrecios(db, tipo) {
  const { config, materiales } = db
  const doc = new jsPDF({ unit: 'mm', format: 'letter' })
  const W = doc.internal.pageSize.getWidth()
  const H = doc.internal.pageSize.getHeight()
  const nombreLista = nombreTipo(tipo, config)
  let y = encabezado(doc, config, 'LISTA DE PRECIOS', [nombreLista, fechaLarga(hoy())])
  const conPublico = tipo !== 'publico'
  const cols = [{ t: 'Producto', x: 15 }]
  if (conPublico) cols.push({ t: 'Precio público', x: 160, a: 'right' })
  cols.push({ t: conPublico ? 'Tu precio' : 'Precio', x: W - 15, a: 'right' })
  y = cabeceraTabla(doc, y, cols)

  const productos = db.productos.filter((p) => p.activo !== 'no').sort((a, b) => (a.categoria || '').localeCompare(b.categoria || '') || a.nombre.localeCompare(b.nombre))
  let cat = null
  let i = 0
  doc.setFontSize(10)
  for (const p of productos) {
    if (p.categoria !== cat) {
      cat = p.categoria
      if (y > H - 30) { pie(doc, config); doc.addPage(); y = cabeceraTabla(doc, 15, cols) }
      doc.setFont('helvetica', 'bold')
      doc.setTextColor(...LILA)
      doc.text(cat || 'Otros', 15, y + 6)
      y += 8
    }
    for (const v of p.variantes || []) {
      if (y > H - 24) { pie(doc, config); doc.addPage(); y = cabeceraTabla(doc, 15, cols) }
      const pr = precios(p, v, materiales, config)
      const l = pr.lista.find((x) => x.id === tipo) || pr.lista[0]
      if (i++ % 2) { doc.setFillColor(...FONDO); doc.rect(12, y, W - 24, 7, 'F') }
      doc.setFont('helvetica', 'normal')
      doc.setTextColor(40, 30, 40)
      const nombre = p.variantes.length > 1 || v.nombre !== 'Único' ? `${p.nombre} · ${v.nombre}` : p.nombre
      doc.text(doc.splitTextToSize(nombre, conPublico ? 120 : 150)[0], 15, y + 5)
      if (conPublico) { doc.setTextColor(...GRIS); doc.text(pesos(pr.publico), 160, y + 5, { align: 'right' }) }
      doc.setFont('helvetica', 'bold')
      doc.setTextColor(...VINO)
      doc.text(pesos(l.precio), W - 15, y + 5, { align: 'right' })
      y += 7
    }
  }
  y += 6
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9)
  doc.setTextColor(...GRIS)
  doc.text(doc.splitTextToSize((config.condiciones || '') + ' Precios sujetos a cambio sin previo aviso.', W - 24), 12, Math.min(y, H - 30))
  pie(doc, config)
  doc.save(`Lista de precios ${nombreLista} ${hoy()}.pdf`)
}

// En el celular abre el menú de compartir con el PDF adjunto (WhatsApp incluido).
// Devuelve false si el equipo no puede compartir archivos: entonces se descarga.
export async function compartirPdf({ doc, nombre }, texto) {
  try {
    const file = new File([doc.output('blob')], nombre, { type: 'application/pdf' })
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], text: texto })
      return true
    }
  } catch (e) {
    if (e?.name === 'AbortError') return true
  }
  doc.save(nombre)
  return false
}
