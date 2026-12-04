// Fuente de datos: Google Sheets (Apps Script) o, si no hay URL, el navegador (localStorage).
import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { SHEETS_API_URL, CONFIG_INICIAL } from './config'
import { nuevoId, siguienteNumero, hoy } from './calculos'
import { datosDeEjemplo } from './ejemplo'

export const TABLAS = ['materiales', 'productos', 'cotizaciones', 'ventas', 'gastos']
const CAMPOS_JSON = { productos: ['variantes'], cotizaciones: ['items'], ventas: ['items', 'stock_descontado'] }
const PREFIJOS = { cotizaciones: 'COT', ventas: 'VEN' }
const CLAVE_LOCAL = 'bymariana:datos:v1'
const CLAVE_TOKEN = 'bymariana:token'

export const modoSheets = !!SHEETS_API_URL

const vacio = () => ({ config: { ...CONFIG_INICIAL }, materiales: [], productos: [], cotizaciones: [], ventas: [], gastos: [] })

function leerFila(tabla, f) {
  const r = { ...f }
  for (const c of CAMPOS_JSON[tabla] || []) {
    if (typeof r[c] === 'string') {
      try {
        r[c] = r[c] ? JSON.parse(r[c]) : []
      } catch {
        r[c] = []
      }
    }
  }
  return r
}
function escribirFila(tabla, f) {
  const r = { ...f }
  for (const c of CAMPOS_JSON[tabla] || []) if (typeof r[c] !== 'string') r[c] = JSON.stringify(r[c] ?? [])
  return r
}

async function api(accion, datos = {}) {
  const token = localStorage.getItem(CLAVE_TOKEN) || ''
  const res = await fetch(SHEETS_API_URL, { method: 'POST', body: JSON.stringify({ accion, token, ...datos }) })
  const j = await res.json()
  if (!j.ok) {
    const e = new Error(j.error || 'Error del servidor')
    e.sesion = j.sesion === false
    throw e
  }
  return j
}

function normalizar(d) {
  const db = vacio()
  db.config = { ...CONFIG_INICIAL, ...(d.config || {}) }
  for (const t of TABLAS) db[t] = (d[t] || []).map((f) => leerFila(t, f))
  return db
}

const Contexto = createContext(null)
export const useDatos = () => useContext(Contexto)

export function ProveedorDatos({ children }) {
  const [db, setDb] = useState(null)
  const [estado, setEstado] = useState('cargando') // cargando | login | listo | error
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(0)

  const cargar = useCallback(async () => {
    setError('')
    if (!modoSheets) {
      let d = null
      try {
        d = JSON.parse(localStorage.getItem(CLAVE_LOCAL) || 'null')
      } catch {
        d = null
      }
      if (!d && new URLSearchParams(location.search).has('demo')) d = datosDeEjemplo()
      setDb(normalizar(d || {}))
      setEstado('listo')
      return
    }
    if (!localStorage.getItem(CLAVE_TOKEN)) return setEstado('login')
    setEstado('cargando')
    try {
      const j = await api('leer')
      setDb(normalizar(j.datos))
      setEstado('listo')
    } catch (e) {
      if (e.sesion) {
        localStorage.removeItem(CLAVE_TOKEN)
        setEstado('login')
      } else {
        setError(e.message)
        setEstado('error')
      }
    }
  }, [])

  useEffect(() => {
    cargar()
  }, [cargar])

  // En modo local todo se guarda en el navegador cada vez que cambia.
  useEffect(() => {
    if (!modoSheets && db) localStorage.setItem(CLAVE_LOCAL, JSON.stringify(db))
  }, [db])

  const conGuardado = async (fn) => {
    setGuardando((n) => n + 1)
    try {
      return await fn()
    } finally {
      setGuardando((n) => n - 1)
    }
  }

  const login = async (usuario, clave) => {
    const j = await api('login', { usuario, clave })
    localStorage.setItem(CLAVE_TOKEN, j.token)
    await cargar()
  }
  const salir = async () => {
    try {
      await api('salir')
    } catch {
      /* sin importancia */
    }
    localStorage.removeItem(CLAVE_TOKEN)
    setDb(null)
    setEstado('login')
  }

  // Crea o actualiza una fila. Devuelve la fila guardada (con id y número).
  const guardar = (tabla, fila) =>
    conGuardado(async () => {
      let f = { ...fila, actualizado: new Date().toISOString() }
      if (!f.id) f.id = nuevoId(tabla.slice(0, 3))
      if (PREFIJOS[tabla] && !f.numero) {
        if (modoSheets) f.numero = '' // lo asigna el servidor
        else f.numero = siguienteNumero(db[tabla], PREFIJOS[tabla], f.fecha || hoy())
      }
      if (modoSheets) {
        const j = await api('guardar', { tabla, fila: escribirFila(tabla, f), prefijo: PREFIJOS[tabla] || '' })
        f = leerFila(tabla, j.fila)
      }
      setDb((d) => {
        const existe = d[tabla].some((x) => x.id === f.id)
        return { ...d, [tabla]: existe ? d[tabla].map((x) => (x.id === f.id ? f : x)) : [...d[tabla], f] }
      })
      return f
    })

  const borrar = (tabla, id) =>
    conGuardado(async () => {
      if (modoSheets) await api('borrar', { tabla, id })
      setDb((d) => ({ ...d, [tabla]: d[tabla].filter((x) => x.id !== id) }))
    })

  const guardarConfig = (cambios) =>
    conGuardado(async () => {
      if (modoSheets) await api('config', { valores: cambios })
      setDb((d) => ({ ...d, config: { ...d.config, ...cambios } }))
    })

  // Copia de seguridad
  const exportar = () => {
    const out = { config: db.config }
    for (const t of TABLAS) out[t] = db[t]
    return out
  }
  const importar = async (datos) => {
    const n = normalizar(datos)
    if (modoSheets) {
      await conGuardado(() =>
        api('importar', {
          config: n.config,
          tablas: Object.fromEntries(TABLAS.map((t) => [t, n[t].map((f) => escribirFila(t, f))])),
        })
      )
    }
    setDb(n)
  }

  return (
    <Contexto.Provider value={{ db, estado, error, guardando, cargar, login, salir, guardar, borrar, guardarConfig, exportar, importar }}>
      {children}
    </Contexto.Provider>
  )
}
