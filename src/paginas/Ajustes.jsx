import { useRef, useState } from 'react'
import { useDatos, modoSheets } from '../datos'
import { niveles, num, pesos, hoy, nuevoId } from '../calculos'
import { Campo, Texto, Numero, confirmar } from '../ui'

export default function Ajustes() {
  const { db, guardarConfig, exportar, importar, salir } = useDatos()
  const [c, setC] = useState(() => ({ ...db.config }))
  const [nivs, setNivs] = useState(() => niveles(db.config))
  const [ocupado, setOcupado] = useState(false)
  const [aviso, setAviso] = useState('')
  const [sueldo, setSueldo] = useState('')
  const [horasMes, setHorasMes] = useState('160')
  const archivo = useRef()
  const cambio = (k) => (v) => setC((x) => ({ ...x, [k]: v }))

  const guardarTodo = async () => {
    setOcupado(true)
    setAviso('')
    try {
      const nuevo = { ...c, niveles: JSON.stringify(nivs.filter((n) => n.nombre?.trim()).map((n) => ({ ...n, descuento: num(n.descuento) }))) }
      const cambios = Object.fromEntries(Object.entries(nuevo).filter(([k, v]) => String(v ?? '') !== String(db.config[k] ?? '')))
      if (Object.keys(cambios).length) await guardarConfig(cambios)
      setAviso('Ajustes guardados ✓')
    } catch (e) {
      setAviso('Error: ' + e.message)
    } finally {
      setOcupado(false)
    }
  }

  const descargar = () => {
    const blob = new Blob([JSON.stringify(exportar(), null, 1)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `by-mariana-copia-${hoy()}.json`
    a.click()
  }
  const subir = async (e) => {
    const f = e.target.files[0]
    e.target.value = ''
    if (!f) return
    if (!confirmar('Esto reemplaza TODOS los datos actuales por los de la copia. ¿Continuar?')) return
    try {
      await importar(JSON.parse(await f.text()))
      alert('Copia cargada.')
      location.reload()
    } catch (err) {
      alert('No se pudo cargar la copia: ' + err.message)
    }
  }

  const sugeridoHora = num(horasMes) > 0 ? Math.round(num(sueldo) / num(horasMes) / 100) * 100 : 0

  return (
    <section>
      <div className="titulo-pagina">
        <div>
          <h1>Ajustes</h1>
          <p>Las reglas con las que la app calcula costos y precios.</p>
        </div>
        <button className="boton primario" disabled={ocupado} onClick={guardarTodo}>{ocupado ? 'Guardando…' : 'Guardar ajustes'}</button>
      </div>
      {aviso && <p className="aviso">{aviso}</p>}

      <div className="panel">
        <h3>Costos y precios</h3>
        <div className="rejilla">
          <Campo etiqueta="Valor de tu hora de trabajo $" ayuda="Lo que quieres ganar por cada hora tejiendo."><Numero valor={c.valor_hora} onCambio={cambio('valor_hora')} /></Campo>
          <Campo etiqueta="Gastos del negocio % sobre el costo" ayuda="Para cubrir agujas, luz, transporte, publicidad…"><Numero valor={c.gastos_pct} onCambio={cambio('gastos_pct')} /></Campo>
          <Campo etiqueta="Margen de ganancia %" ayuda="Porcentaje del precio de venta que es ganancia."><Numero valor={c.margen} onCambio={cambio('margen')} /></Campo>
          <Campo etiqueta="Margen mínimo aceptable %" ayuda="Por debajo de esto, la app avisa."><Numero valor={c.margen_minimo} onCambio={cambio('margen_minimo')} /></Campo>
          <Campo etiqueta="Redondear precios a $" ayuda="Ej: 1000 → $33.333 queda en $34.000"><Numero valor={c.redondeo} onCambio={cambio('redondeo')} /></Campo>
        </div>
        <details className="calculadora">
          <summary>¿No sabes cuánto vale tu hora? Calcúlalo</summary>
          <div className="rejilla">
            <Campo etiqueta="Cuánto quieres ganar al mes $"><Numero valor={sueldo} onCambio={setSueldo} /></Campo>
            <Campo etiqueta="Horas que tejes al mes" ayuda="Ej: 4 h diarias × 20 días = 80"><Numero valor={horasMes} onCambio={setHorasMes} /></Campo>
          </div>
          {sugeridoHora > 0 && (
            <p>
              Tu hora debería valer <strong>{pesos(sugeridoHora)}</strong>.{' '}
              <button className="enlace" onClick={() => cambio('valor_hora')(String(sugeridoHora))}>Usar este valor</button>
            </p>
          )}
        </details>
        <p className="gris pequeno">
          Cómo calcula: costo = materiales + otros + (horas × valor hora) + % gastos. Precio al público = costo ÷ (1 − margen), redondeado hacia arriba.
          Con 40 % de margen, un costo de $20.000 da un precio de $34.000.
        </p>
      </div>

      <div className="panel">
        <h3>Precios para distribuidores y puntos de venta</h3>
        <p className="gris pequeno">Cada lista es un descuento sobre el precio al público.</p>
        {nivs.map((n, i) => (
          <div key={n.id} className="linea-nivel">
            <Texto valor={n.nombre} onCambio={(v) => setNivs((x) => x.map((y, j) => (j === i ? { ...y, nombre: v } : y)))} placeholder="Nombre" />
            <span>descuento</span>
            <Numero valor={n.descuento} onCambio={(v) => setNivs((x) => x.map((y, j) => (j === i ? { ...y, descuento: v } : y)))} />
            <span>%</span>
            <button className="quitar" aria-label="Quitar" onClick={() => setNivs((x) => x.filter((_, j) => j !== i))}>×</button>
          </div>
        ))}
        <button className="boton chico" onClick={() => setNivs((x) => [...x, { id: nuevoId('niv'), nombre: '', descuento: 10 }])}>+ Otra lista</button>
      </div>

      <div className="panel">
        <h3>Tu negocio (sale en las cotizaciones)</h3>
        <div className="rejilla">
          <Campo etiqueta="Nombre del negocio"><Texto valor={c.negocio} onCambio={cambio('negocio')} /></Campo>
          <Campo etiqueta="Tu nombre"><Texto valor={c.responsable} onCambio={cambio('responsable')} /></Campo>
          <Campo etiqueta="Cédula o NIT"><Texto valor={c.documento} onCambio={cambio('documento')} /></Campo>
          <Campo etiqueta="Celular / WhatsApp"><Texto valor={c.telefono} onCambio={cambio('telefono')} /></Campo>
          <Campo etiqueta="Instagram"><Texto valor={c.instagram} onCambio={cambio('instagram')} /></Campo>
          <Campo etiqueta="Ciudad"><Texto valor={c.ciudad} onCambio={cambio('ciudad')} /></Campo>
          <Campo etiqueta="Validez de las cotizaciones (días)"><Numero valor={c.cotizacion_validez} onCambio={cambio('cotizacion_validez')} /></Campo>
          <Campo etiqueta="Tiempo de entrega"><Texto valor={c.tiempo_entrega} onCambio={cambio('tiempo_entrega')} /></Campo>
          <Campo etiqueta="Condiciones (salen al final de la cotización)" ancho="completo"><textarea rows={3} value={c.condiciones || ''} onChange={(e) => cambio('condiciones')(e.target.value)} /></Campo>
        </div>
      </div>

      <div className="panel">
        <h3>Listas</h3>
        <p className="gris pequeno">Separadas por comas.</p>
        <div className="rejilla">
          <Campo etiqueta="Canales de venta" ancho="completo"><Texto valor={c.canales} onCambio={cambio('canales')} /></Campo>
          <Campo etiqueta="Formas de pago" ancho="completo"><Texto valor={c.metodos_pago} onCambio={cambio('metodos_pago')} /></Campo>
          <Campo etiqueta="Categorías de gastos" ancho="completo"><Texto valor={c.categorias_gasto} onCambio={cambio('categorias_gasto')} /></Campo>
          <Campo etiqueta="Categorías de productos" ancho="completo"><Texto valor={c.categorias_producto} onCambio={cambio('categorias_producto')} /></Campo>
        </div>
      </div>

      <div className="panel">
        <h3>Copia de seguridad</h3>
        <p className="gris pequeno">
          {modoSheets
            ? 'Tus datos se guardan en Google Sheets. Igual puedes descargar una copia cuando quieras.'
            : 'Tus datos están guardados en este navegador. Descarga una copia de vez en cuando para no perderlos.'}
        </p>
        <div className="acciones">
          <button className="boton" onClick={descargar}>Descargar copia</button>
          <button className="boton" onClick={() => archivo.current.click()}>Cargar una copia</button>
          <input ref={archivo} type="file" accept="application/json" hidden onChange={subir} />
          {modoSheets && <button className="boton" onClick={salir}>Cerrar sesión</button>}
        </div>
      </div>
      <p className="firma">Hecho con cariño por JCS Consultoría Developments</p>
    </section>
  )
}
