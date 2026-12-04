import { useState } from 'react'
import { useDatos } from '../datos'
import { costoUnitario, pesos, num, UNIDADES } from '../calculos'
import { Modal, Campo, Texto, Numero, Selector, Vacio, confirmar } from '../ui'

const fmtUnit = (v) => '$' + (v < 10 ? v.toFixed(2) : v < 100 ? v.toFixed(1) : Math.round(v).toLocaleString('es-CO')).replace('.', ',')

export default function Materiales() {
  const { db, guardar, borrar } = useDatos()
  const [editando, setEditando] = useState(null)
  const [buscar, setBuscar] = useState('')

  const usos = (id) => db.productos.filter((p) => (p.variantes || []).some((v) => (v.materiales || []).some((m) => m.material_id === id)))
  const lista = db.materiales
    .filter((m) => m.nombre.toLowerCase().includes(buscar.toLowerCase()))
    .sort((a, b) => a.nombre.localeCompare(b.nombre))

  return (
    <section>
      <div className="titulo-pagina">
        <div>
          <h1>Materiales</h1>
          <p>El precio al que compras cada material. Si cambia un precio, el costo de todos los productos se actualiza solo.</p>
        </div>
        <button className="boton primario" onClick={() => setEditando({ unidad: 'g' })}>+ Material</button>
      </div>
      {db.materiales.length > 5 && <input className="buscador" placeholder="Buscar material…" value={buscar} onChange={(e) => setBuscar(e.target.value)} />}
      {db.materiales.length === 0 ? (
        <Vacio titulo="Aún no hay materiales" texto="Empieza por el hilo, el relleno, los ojos de seguridad y el empaque.">
          <button className="boton primario" onClick={() => setEditando({ unidad: 'g' })}>Agregar el primero</button>
        </Vacio>
      ) : (
        <div className="tabla-envoltura">
          <table className="tabla">
            <thead>
              <tr><th>Material</th><th>Lo compras así</th><th className="num">Costo por unidad</th><th>Se usa en</th></tr>
            </thead>
            <tbody>
              {lista.map((m) => (
                <tr key={m.id} onClick={() => setEditando(m)} className="clic">
                  <td><strong>{m.nombre}</strong>{m.proveedor && <small className="gris"> · {m.proveedor}</small>}</td>
                  <td>{num(m.cantidad_presentacion).toLocaleString('es-CO')} {m.unidad} por {pesos(m.precio_presentacion)}</td>
                  <td className="num">{fmtUnit(costoUnitario(m))} / {m.unidad}</td>
                  <td className="gris">{usos(m.id).length} producto(s)</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {editando && (
        <EditorMaterial
          inicial={editando}
          usos={editando.id ? usos(editando.id) : []}
          onCerrar={() => setEditando(null)}
          onGuardar={async (m) => {
            await guardar('materiales', m)
            setEditando(null)
          }}
          onBorrar={async () => {
            await borrar('materiales', editando.id)
            setEditando(null)
          }}
        />
      )}
    </section>
  )
}

function EditorMaterial({ inicial, usos, onCerrar, onGuardar, onBorrar }) {
  const [m, setM] = useState(inicial)
  const [ocupado, setOcupado] = useState(false)
  const c = (k) => (v) => setM((x) => ({ ...x, [k]: v }))
  const valido = m.nombre?.trim() && num(m.cantidad_presentacion) > 0 && num(m.precio_presentacion) >= 0
  const ok = async () => {
    setOcupado(true)
    try {
      await onGuardar({ ...m, nombre: m.nombre.trim() })
    } catch (e) {
      alert(e.message)
      setOcupado(false)
    }
  }
  return (
    <Modal
      titulo={m.id ? 'Editar material' : 'Nuevo material'}
      onCerrar={onCerrar}
      pie={
        <>
          {m.id && (
            <button
              className="boton peligro"
              disabled={ocupado}
              onClick={() => {
                if (usos.length) return alert('Este material se usa en: ' + usos.map((u) => u.nombre).join(', ') + '. Quítalo de esos productos antes de borrarlo.')
                if (confirmar('¿Borrar este material?')) onBorrar()
              }}
            >
              Borrar
            </button>
          )}
          <span className="espacio" />
          <button className="boton" onClick={onCerrar}>Cancelar</button>
          <button className="boton primario" disabled={!valido || ocupado} onClick={ok}>Guardar</button>
        </>
      }
    >
      <div className="rejilla">
        <Campo etiqueta="Nombre" ancho="completo"><Texto valor={m.nombre} onCambio={c('nombre')} placeholder="Ej: Hilo algodón 100 g" autoFocus /></Campo>
        <Campo etiqueta="Unidad para medir" ayuda="Cómo lo vas a contar en cada producto."><Selector valor={m.unidad} onCambio={c('unidad')} opciones={UNIDADES} /></Campo>
        <Campo etiqueta={`Cantidad que trae (${m.unidad || 'unidades'})`} ayuda="Ej: un ovillo de 100 g → 100"><Numero valor={m.cantidad_presentacion} onCambio={c('cantidad_presentacion')} /></Campo>
        <Campo etiqueta="Precio que pagas por eso"><Numero valor={m.precio_presentacion} onCambio={c('precio_presentacion')} placeholder="$" /></Campo>
        <Campo etiqueta="Proveedor (opcional)"><Texto valor={m.proveedor} onCambio={c('proveedor')} /></Campo>
      </div>
      {valido && (
        <p className="resaltado">
          Cada {m.unidad} te cuesta <strong>{fmtUnit(costoUnitario(m))}</strong>
        </p>
      )}
      {usos.length > 0 && <p className="gris">Se usa en: {usos.map((u) => u.nombre).join(', ')}</p>}
    </Modal>
  )
}
