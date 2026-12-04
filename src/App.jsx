import { useEffect, useState } from 'react'
import { useDatos, modoSheets } from './datos'
import Inicio from './paginas/Inicio'
import Productos from './paginas/Productos'
import Materiales from './paginas/Materiales'
import { Cotizaciones, Ventas } from './paginas/Documentos'
import Gastos from './paginas/Gastos'
import Informes from './paginas/Informes'
import Ajustes from './paginas/Ajustes'

const PAGINAS = [
  { id: 'inicio', nombre: 'Inicio', icono: '🏠', C: Inicio },
  { id: 'productos', nombre: 'Productos', icono: '🧸', C: Productos },
  { id: 'materiales', nombre: 'Materiales', icono: '🧶', C: Materiales },
  { id: 'cotizaciones', nombre: 'Cotizaciones', icono: '📝', C: Cotizaciones },
  { id: 'ventas', nombre: 'Ventas', icono: '💰', C: Ventas },
  { id: 'gastos', nombre: 'Gastos', icono: '🧾', C: Gastos },
  { id: 'informes', nombre: 'Rentabilidad', icono: '📊', C: Informes },
  { id: 'ajustes', nombre: 'Ajustes', icono: '⚙️', C: Ajustes },
]

const leerHash = () => {
  const [pagina, ...resto] = location.hash.replace(/^#\/?/, '').split('/')
  return { pagina: PAGINAS.some((p) => p.id === pagina) ? pagina : 'inicio', param: resto.join('/') }
}
export const ir = (pagina, param = '') => {
  location.hash = '/' + pagina + (param ? '/' + param : '')
}

function Login() {
  const { login } = useDatos()
  const [clave, setClave] = useState('')
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)
  const entrar = async (e) => {
    e.preventDefault()
    setEnviando(true)
    setError('')
    try {
      await login('', clave)
    } catch (err) {
      setError(err.message)
      setEnviando(false)
    }
  }
  return (
    <div className="pantalla-login">
      <form onSubmit={entrar} className="caja-login">
        <img src="./logo.jpg" alt="By Mariana Crochet" />
        <label className="campo">
          <span>Contraseña</span>
          <input type="password" autoFocus value={clave} onChange={(e) => setClave(e.target.value)} />
        </label>
        {error && <p className="error">{error}</p>}
        <button className="boton primario" disabled={enviando || !clave}>{enviando ? 'Entrando…' : 'Entrar'}</button>
      </form>
    </div>
  )
}

export default function App() {
  const { estado, error, cargar, guardando } = useDatos()
  const [ruta, setRuta] = useState(leerHash)
  useEffect(() => {
    const f = () => {
      setRuta(leerHash())
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', f)
    return () => window.removeEventListener('hashchange', f)
  }, [])

  if (estado === 'login') return <Login />
  if (estado === 'cargando') return <div className="cargando"><img src="./icono.jpg" alt="" /><p>Cargando…</p></div>
  if (estado === 'error')
    return (
      <div className="cargando">
        <p>No se pudieron cargar los datos: {error}</p>
        <button className="boton primario" onClick={cargar}>Reintentar</button>
      </div>
    )

  const actual = PAGINAS.find((p) => p.id === ruta.pagina)
  const C = actual.C
  return (
    <div className="app">
      <aside className="menu">
        <a className="marca" href="#/inicio">
          <img src="./icono.jpg" alt="" />
          <div>
            <strong>By Mariana</strong>
            <span>CROCHET</span>
          </div>
        </a>
        <nav>
          {PAGINAS.map((p) => (
            <a key={p.id} href={'#/' + p.id} className={p.id === actual.id ? 'activo' : ''}>
              <span className="ico">{p.icono}</span>
              <span>{p.nombre}</span>
            </a>
          ))}
        </nav>
        <p className="modo">{guardando ? 'Guardando…' : modoSheets ? 'Conectado a Google Sheets' : 'Datos en este equipo'}</p>
      </aside>
      <main className="contenido">
        <C param={ruta.param} />
      </main>
    </div>
  )
}
