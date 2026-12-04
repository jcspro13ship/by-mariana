// Cálculos de costo, precio y rentabilidad de By Mariana.

export const num = (v) => {
  if (typeof v === 'number') return isFinite(v) ? v : 0
  const n = parseFloat(String(v ?? '').replace(/\s/g, '').replace(',', '.'))
  return isFinite(n) ? n : 0
}

export const pesos = (n) => '$' + Math.round(num(n)).toLocaleString('es-CO')
export const pct = (n) => (isFinite(n) ? (n * 100).toFixed(1).replace(/\.0$/, '') : '0') + ' %'
export const hoy = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
export const mesDe = (fecha) => String(fecha || '').slice(0, 7)
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
export const nombreMes = (aaaamm) => {
  const [a, m] = String(aaaamm).split('-')
  return `${MESES[Number(m) - 1] || ''} ${a}`
}
export const fechaLarga = (f) => {
  if (!f) return ''
  const [a, m, d] = String(f).slice(0, 10).split('-')
  return `${Number(d)} de ${MESES[Number(m) - 1]} de ${a}`
}
export const sumarDias = (f, dias) => {
  const d = new Date(String(f).slice(0, 10) + 'T12:00:00')
  d.setDate(d.getDate() + num(dias))
  return d.toISOString().slice(0, 10)
}
export const nuevoId = (p = 'x') => p + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)

export const UNIDADES = ['g', 'unidad', 'metro', 'cm', 'ovillo', 'paquete']

export function costoUnitario(mat) {
  const c = num(mat?.cantidad_presentacion) || 1
  return num(mat?.precio_presentacion) / c
}

// Costo de una variante (tamaño) de un producto.
export function costear(variante, materiales, config) {
  const mapa = Object.fromEntries((materiales || []).map((m) => [m.id, m]))
  const lineas = (variante?.materiales || []).map((l) => {
    const m = mapa[l.material_id]
    const cu = m ? costoUnitario(m) : 0
    return { ...l, nombre: m ? m.nombre : '(material borrado)', unidad: m ? m.unidad : '', costo_unitario: cu, costo: cu * num(l.cantidad) }
  })
  const materialesCosto = lineas.reduce((s, l) => s + l.costo, 0)
  const otros = num(variante?.otros)
  const manoObra = num(variante?.horas) * num(config.valor_hora)
  const base = materialesCosto + otros + manoObra
  const indirectos = (base * num(config.gastos_pct)) / 100
  return {
    lineas,
    materiales: materialesCosto,
    otros,
    manoObra,
    indirectos,
    costoReal: materialesCosto + otros, // lo que se paga en materiales y otros
    costo: base + indirectos, // costo completo para fijar el precio
  }
}

export const redondearArriba = (v, paso) => {
  paso = num(paso)
  return paso > 0 ? Math.ceil(v / paso - 1e-9) * paso : Math.round(v)
}
export const redondear = (v, paso) => {
  paso = num(paso)
  return paso > 0 ? Math.round(v / paso) * paso : Math.round(v)
}

export function niveles(config) {
  try {
    const n = typeof config.niveles === 'string' ? JSON.parse(config.niveles) : config.niveles
    return Array.isArray(n) ? n : []
  } catch {
    return []
  }
}

export const margenDe = (precio, costo) => (precio > 0 ? (precio - costo) / precio : 0)

// Estado del margen: 'ok', 'bajo' (por debajo del mínimo) o 'perdida' (precio menor que el costo).
export function estadoMargen(margen, config) {
  if (margen < 0) return 'perdida'
  if (margen < num(config.margen_minimo) / 100) return 'bajo'
  return 'ok'
}

// Precios de una variante: sugerido por margen, público (manual o sugerido) y por cada nivel.
export function precios(producto, variante, materiales, config) {
  const c = costear(variante, materiales, config)
  const margenTxt = producto?.margen
  const margen = (margenTxt !== '' && margenTxt != null ? num(margenTxt) : num(config.margen)) / 100
  const sugerido = margen < 1 ? redondearArriba(c.costo / (1 - margen), config.redondeo) : 0
  const manual = num(variante?.precio_manual)
  const publico = manual > 0 ? manual : sugerido
  const lista = [{ id: 'publico', nombre: 'Público', descuento: 0, precio: publico }].concat(
    niveles(config).map((n) => ({ ...n, precio: redondear(publico * (1 - num(n.descuento) / 100), config.redondeo) }))
  )
  return {
    costo: c,
    margenObjetivo: margen,
    sugerido,
    manual: manual > 0,
    publico,
    lista: lista.map((l) => ({ ...l, margen: margenDe(l.precio, c.costo), estado: estadoMargen(margenDe(l.precio, c.costo), config) })),
  }
}

export function precioPara(producto, variante, materiales, config, tipo) {
  const p = precios(producto, variante, materiales, config)
  const l = p.lista.find((x) => x.id === tipo) || p.lista[0]
  return { precio: l.precio, costo: p.costo }
}

export const nombreTipo = (tipo, config) =>
  tipo === 'publico' || !tipo ? 'Público' : niveles(config).find((n) => n.id === tipo)?.nombre || tipo

export function totales(doc) {
  const items = doc.items || []
  const subtotal = items.reduce((s, i) => s + num(i.cantidad) * num(i.precio), 0)
  const descuento = num(doc.descuento)
  const envio = num(doc.envio)
  const costoMateriales = items.reduce((s, i) => s + num(i.cantidad) * num(i.costo_materiales), 0)
  const costoManoObra = items.reduce((s, i) => s + num(i.cantidad) * num(i.costo_mano_obra), 0)
  const neto = subtotal - descuento
  return {
    subtotal,
    descuento,
    envio,
    total: neto + envio,
    costoMateriales,
    costoManoObra,
    utilidad: neto - costoMateriales - costoManoObra,
  }
}

export function lista(config, clave) {
  return String(config[clave] || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
}

// Siguiente número tipo COT-2026-001.
export function siguienteNumero(filas, prefijo, fecha) {
  const anio = String(fecha || hoy()).slice(0, 4)
  const base = `${prefijo}-${anio}-`
  const max = (filas || []).reduce((m, f) => {
    const s = String(f.numero || '')
    return s.startsWith(base) ? Math.max(m, num(s.slice(base.length))) : m
  }, 0)
  return base + String(max + 1).padStart(3, '0')
}

// Informe de un periodo: ventas, costos, gastos y utilidad.
export function informe(ventas, gastos, filtro) {
  const vs = ventas.filter((v) => v.estado !== 'Anulada' && filtro(v.fecha))
  const gs = gastos.filter((g) => filtro(g.fecha))
  const r = { ventas: 0, descuentos: 0, costoMateriales: 0, manoObra: 0, gastos: 0, cantidad: vs.length, porCanal: {}, porProducto: {}, porGasto: {} }
  for (const v of vs) {
    const t = totales(v)
    const ingreso = t.subtotal - t.descuento
    r.ventas += ingreso
    r.costoMateriales += t.costoMateriales
    r.manoObra += t.costoManoObra
    const c = (r.porCanal[v.canal || 'Sin canal'] ||= { ventas: 0, utilidad: 0, cantidad: 0 })
    c.ventas += ingreso
    c.utilidad += t.utilidad
    c.cantidad += 1
    const factor = t.subtotal > 0 ? ingreso / t.subtotal : 1 // reparte el descuento entre los productos
    for (const i of v.items || []) {
      const k = i.nombre || 'Otro'
      const p = (r.porProducto[k] ||= { unidades: 0, ventas: 0, utilidad: 0 })
      const venta = num(i.cantidad) * num(i.precio) * factor
      p.unidades += num(i.cantidad)
      p.ventas += venta
      p.utilidad += venta - num(i.cantidad) * (num(i.costo_materiales) + num(i.costo_mano_obra))
    }
  }
  for (const g of gs) {
    r.gastos += num(g.valor)
    r.porGasto[g.categoria || 'Otros'] = (r.porGasto[g.categoria || 'Otros'] || 0) + num(g.valor)
  }
  r.utilidadBruta = r.ventas - r.costoMateriales - r.manoObra
  r.utilidadNeta = r.utilidadBruta - r.gastos
  r.paraMariana = r.utilidadNeta + r.manoObra
  r.margenBruto = r.ventas > 0 ? r.utilidadBruta / r.ventas : 0
  r.margenNeto = r.ventas > 0 ? r.utilidadNeta / r.ventas : 0
  return r
}
