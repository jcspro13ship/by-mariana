/**
 * By Mariana Crochet · API de la app de costos y ventas sobre Google Sheets.
 * Pegar en Extensiones → Apps Script del Sheet y publicar como aplicación web
 * (Ejecutar como: yo · Quién tiene acceso: cualquier persona).
 * La contraseña se crea desde el menú del Sheet "By Mariana → Crear o cambiar contraseña".
 */
const VERSION = 1

const ESTRUCTURA = {
  Materiales: ['id', 'nombre', 'unidad', 'cantidad_presentacion', 'precio_presentacion', 'proveedor', 'actualizado'],
  Productos: ['id', 'nombre', 'categoria', 'descripcion', 'foto_url', 'margen', 'activo', 'variantes', 'actualizado'],
  Cotizaciones: ['id', 'numero', 'fecha', 'estado', 'cliente', 'telefono', 'tipo_precio', 'items', 'descuento', 'envio', 'total', 'validez_dias', 'notas', 'venta', 'actualizado'],
  Ventas: ['id', 'numero', 'fecha', 'estado', 'canal', 'metodo_pago', 'cliente', 'telefono', 'tipo_precio', 'items', 'subtotal', 'descuento', 'envio', 'total',
    'costo_materiales', 'costo_mano_obra', 'utilidad', 'cotizacion', 'notas', 'stock_descontado', 'actualizado'],
  Gastos: ['id', 'fecha', 'categoria', 'descripcion', 'valor', 'actualizado'],
  Configuracion: ['clave', 'valor'],
}
const HOJA = { materiales: 'Materiales', productos: 'Productos', cotizaciones: 'Cotizaciones', ventas: 'Ventas', gastos: 'Gastos' }
const DIAS_SESION = 90

// ---------- Menú del Sheet ----------

function onOpen() {
  SpreadsheetApp.getUi().createMenu('By Mariana')
    .addItem('1. Preparar las pestañas', 'prepararHojas')
    .addItem('2. Crear o cambiar contraseña', 'cambiarClave')
    .addItem('3. Cerrar todas las sesiones', 'cerrarSesiones')
    .addToUi()
}

function prepararHojas() {
  asegurarEstructura_()
  SpreadsheetApp.getUi().alert('Listo: las pestañas están preparadas (versión ' + VERSION + ').')
}

function cambiarClave() {
  const ui = SpreadsheetApp.getUi()
  const r = ui.prompt('Contraseña de la app', 'Escribe la nueva contraseña (mínimo 6 caracteres):', ui.ButtonSet.OK_CANCEL)
  if (r.getSelectedButton() !== ui.Button.OK) return
  const clave = r.getResponseText()
  if (clave.length < 6) return ui.alert('Debe tener al menos 6 caracteres.')
  const sal = Utilities.getUuid()
  const p = PropertiesService.getScriptProperties()
  p.setProperty('CLAVE_SAL', sal)
  p.setProperty('CLAVE_HASH', hash_(sal + clave))
  p.deleteProperty('TOKENS')
  ui.alert('Contraseña guardada. Las sesiones abiertas se cerraron.')
}

function cerrarSesiones() {
  PropertiesService.getScriptProperties().deleteProperty('TOKENS')
  SpreadsheetApp.getUi().alert('Se cerraron todas las sesiones.')
}

// ---------- Web app ----------

function doGet() {
  return json_({ ok: true, app: 'By Mariana', version: VERSION })
}

function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents)
    if (d.accion === 'login') return json_(login_(d.clave))
    if (!sesionValida_(d.token)) return json_({ ok: false, sesion: false, error: 'La sesión terminó. Vuelve a entrar.' })
    asegurarEstructura_()
    switch (d.accion) {
      case 'leer': return json_({ ok: true, datos: leerTodo_(), version: VERSION })
      case 'guardar': return conBloqueo_(() => json_({ ok: true, fila: guardarFila_(d.tabla, d.fila, d.prefijo) }))
      case 'borrar': return conBloqueo_(() => { borrarFila_(d.tabla, d.id); return json_({ ok: true }) })
      case 'config': return conBloqueo_(() => { guardarConfig_(d.valores || {}); return json_({ ok: true }) })
      case 'importar': return conBloqueo_(() => { importar_(d); return json_({ ok: true }) })
      case 'salir': return json_(salir_(d.token))
      default: return json_({ ok: false, error: 'Acción desconocida' })
    }
  } catch (err) {
    return json_({ ok: false, error: String(err && err.message || err) })
  }
}

// ---------- Sesión ----------

function hash_(t) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, t, Utilities.Charset.UTF_8)
    .map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2) }).join('')
}

function login_(clave) {
  const cache = CacheService.getScriptCache()
  const intentos = Number(cache.get('intentos') || 0)
  if (intentos >= 10) return { ok: false, error: 'Demasiados intentos. Espera 10 minutos.' }
  const p = PropertiesService.getScriptProperties()
  const h = p.getProperty('CLAVE_HASH')
  if (!h) return { ok: false, error: 'Aún no hay contraseña. Créala en el Sheet: menú By Mariana → Crear o cambiar contraseña.' }
  if (hash_(p.getProperty('CLAVE_SAL') + String(clave || '')) !== h) {
    cache.put('intentos', String(intentos + 1), 600)
    return { ok: false, error: 'Contraseña incorrecta.' }
  }
  const token = Utilities.getUuid() + Utilities.getUuid()
  const tokens = tokens_()
  tokens[hash_(token)] = Date.now() + DIAS_SESION * 864e5
  p.setProperty('TOKENS', JSON.stringify(tokens))
  return { ok: true, token: token }
}

function tokens_() {
  let t = {}
  try { t = JSON.parse(PropertiesService.getScriptProperties().getProperty('TOKENS') || '{}') } catch (e) { t = {} }
  const ahora = Date.now()
  Object.keys(t).forEach(function (k) { if (t[k] < ahora) delete t[k] })
  return t
}

function sesionValida_(token) {
  if (!token) return false
  return !!tokens_()[hash_(token)]
}

function salir_(token) {
  const t = tokens_()
  delete t[hash_(token)]
  PropertiesService.getScriptProperties().setProperty('TOKENS', JSON.stringify(t))
  return { ok: true }
}

// ---------- Hojas ----------

function asegurarEstructura_() {
  const p = PropertiesService.getScriptProperties()
  if (p.getProperty('ESTRUCTURA_V') === String(VERSION)) return
  const ss = SpreadsheetApp.getActive()
  Object.keys(ESTRUCTURA).forEach(function (nombre) {
    let h = ss.getSheetByName(nombre)
    if (!h) h = ss.insertSheet(nombre)
    const cols = ESTRUCTURA[nombre]
    const actuales = h.getLastColumn() ? h.getRange(1, 1, 1, h.getLastColumn()).getValues()[0] : []
    const faltan = cols.filter(function (c) { return actuales.indexOf(c) < 0 })
    if (faltan.length) h.getRange(1, actuales.length + 1, 1, faltan.length).setValues([faltan])
    h.getRange(1, 1, 1, h.getLastColumn()).setFontWeight('bold').setBackground('#fbd3e2')
    h.setFrozenRows(1)
    // Todo como texto: así "085" o una fecha no cambian de formato.
    h.getRange(2, 1, h.getMaxRows() - 1, h.getMaxColumns()).setNumberFormat('@')
  })
  const hoja1 = ss.getSheetByName('Hoja 1') || ss.getSheetByName('Sheet1')
  if (hoja1 && hoja1.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(hoja1)
  p.setProperty('ESTRUCTURA_V', String(VERSION))
}

function hoja_(tabla) {
  const nombre = HOJA[tabla]
  if (!nombre) throw new Error('Tabla desconocida: ' + tabla)
  return SpreadsheetApp.getActive().getSheetByName(nombre)
}

function leerHoja_(h) {
  const n = h.getLastRow()
  if (n < 2) return []
  const vals = h.getRange(1, 1, n, h.getLastColumn()).getDisplayValues()
  const cab = vals[0]
  return vals.slice(1).filter(function (r) { return r.some(String) }).map(function (r) {
    const o = {}
    cab.forEach(function (c, i) { if (c) o[c] = r[i] })
    return o
  })
}

function leerTodo_() {
  const out = { config: {} }
  Object.keys(HOJA).forEach(function (t) { out[t] = leerHoja_(hoja_(t)) })
  leerHoja_(SpreadsheetApp.getActive().getSheetByName('Configuracion')).forEach(function (r) { out.config[r.clave] = r.valor })
  return out
}

function conBloqueo_(fn) {
  const l = LockService.getScriptLock()
  l.waitLock(20000)
  try { return fn() } finally { l.releaseLock() }
}

function siguienteNumero_(h, prefijo, fecha) {
  const anio = String(fecha || new Date().toISOString()).slice(0, 4)
  const base = prefijo + '-' + anio + '-'
  let max = 0
  leerHoja_(h).forEach(function (r) {
    const s = String(r.numero || '')
    if (s.indexOf(base) === 0) max = Math.max(max, Number(s.slice(base.length)) || 0)
  })
  return base + ('00' + (max + 1)).slice(-3)
}

function guardarFila_(tabla, fila, prefijo) {
  const h = hoja_(tabla)
  const cab = h.getRange(1, 1, 1, h.getLastColumn()).getValues()[0]
  if (!fila.id) fila.id = tabla.slice(0, 3) + '_' + Utilities.getUuid().slice(0, 12)
  if (prefijo && !fila.numero) fila.numero = siguienteNumero_(h, prefijo, fila.fecha)
  const valores = cab.map(function (c) { return fila[c] == null ? '' : String(fila[c]) })
  const ids = h.getLastRow() > 1 ? h.getRange(2, 1, h.getLastRow() - 1, 1).getDisplayValues().map(function (r) { return r[0] }) : []
  const i = ids.indexOf(String(fila.id))
  const n = i >= 0 ? i + 2 : h.getLastRow() + 1
  h.getRange(n, 1, 1, cab.length).setNumberFormat('@').setValues([valores])
  const out = {}
  cab.forEach(function (c, k) { if (c) out[c] = valores[k] })
  return out
}

function borrarFila_(tabla, id) {
  const h = hoja_(tabla)
  if (h.getLastRow() < 2) return
  const ids = h.getRange(2, 1, h.getLastRow() - 1, 1).getDisplayValues().map(function (r) { return r[0] })
  const i = ids.indexOf(String(id))
  if (i >= 0) h.deleteRow(i + 2)
}

function guardarConfig_(valores) {
  const h = SpreadsheetApp.getActive().getSheetByName('Configuracion')
  const filas = h.getLastRow() > 1 ? h.getRange(2, 1, h.getLastRow() - 1, 1).getDisplayValues().map(function (r) { return r[0] }) : []
  Object.keys(valores).forEach(function (k) {
    const i = filas.indexOf(k)
    if (i >= 0) h.getRange(i + 2, 2).setNumberFormat('@').setValue(String(valores[k]))
    else { h.appendRow([k, String(valores[k])]); filas.push(k) }
  })
}

function importar_(d) {
  Object.keys(HOJA).forEach(function (t) {
    const h = hoja_(t)
    if (h.getLastRow() > 1) h.getRange(2, 1, h.getLastRow() - 1, h.getLastColumn()).clearContent()
    const cab = h.getRange(1, 1, 1, h.getLastColumn()).getValues()[0]
    const filas = ((d.tablas || {})[t] || []).map(function (f) { return cab.map(function (c) { return f[c] == null ? '' : String(f[c]) }) })
    if (filas.length) h.getRange(2, 1, filas.length, cab.length).setNumberFormat('@').setValues(filas)
  })
  const hc = SpreadsheetApp.getActive().getSheetByName('Configuracion')
  if (hc.getLastRow() > 1) hc.getRange(2, 1, hc.getLastRow() - 1, 2).clearContent()
  guardarConfig_(d.config || {})
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON)
}
