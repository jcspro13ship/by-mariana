import { useState } from 'react'
import { useDatos } from '../datos'
import { pesos, num, hoy, mesDe, nombreMes, lista as listaConfig } from '../calculos'
import { Modal, Campo, Texto, Numero, Selector, Vacio, Tarjeta, confirmar } from '../ui'

export default function Gastos() {
  const { db, guardar, borrar } = useDatos()
  const [editando, setEditando] = useState(null)
  const meses = [...new Set([mesDe(hoy()), ...db.gastos.map((g) => mesDe(g.fecha))])].sort().reverse()
  const [mes, setMes] = useState(mesDe(hoy()))
  const cats = listaConfig(db.config, 'categorias_gasto')
  const delMes = db.gastos.filter((g) => mesDe(g.fecha) === mes).sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)))
  const total = delMes.reduce((s, g) => s + num(g.valor), 0)
  const nuevo = () => setEditando({ fecha: hoy(), categoria: cats[0] || '', valor: '' })

  return (
    <section>
      <div className="titulo-pagina">
        <div>
          <h1>Gastos del negocio</h1>
          <p>Publicidad, transporte, ferias, herramientas… Lo que no hace parte del costo de cada producto.</p>
        </div>
        <button className="boton primario" onClick={nuevo}>+ Gasto</button>
      </div>
      <p className="aviso">
        No registres aquí la compra de hilo, relleno u otros materiales: ese costo ya se descuenta en cada venta. Si lo anotas también aquí, se contaría dos veces.
      </p>
      <div className="filtros">
        <Selector valor={mes} onCambio={setMes} opciones={meses.map((m) => ({ v: m, t: nombreMes(m) }))} />
      </div>
      <div className="kpis"><Tarjeta titulo="Gastos del mes" valor={pesos(total)} detalle={`${delMes.length} registro(s)`} tono="rosa" /></div>
      {delMes.length === 0 ? (
        <Vacio icono="🧾" titulo="No hay gastos en este mes"><button className="boton primario" onClick={nuevo}>Registrar gasto</button></Vacio>
      ) : (
        <div className="tabla-envoltura">
          <table className="tabla">
            <thead><tr><th>Fecha</th><th>Categoría</th><th>Descripción</th><th className="num">Valor</th></tr></thead>
            <tbody>
              {delMes.map((g) => (
                <tr key={g.id} className="clic" onClick={() => setEditando(g)}>
                  <td>{g.fecha}</td><td>{g.categoria}</td><td>{g.descripcion}</td><td className="num">{pesos(g.valor)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {editando && <EditorGasto inicial={editando} cats={cats} onCerrar={() => setEditando(null)} guardar={guardar} borrar={borrar} />}
    </section>
  )
}

function EditorGasto({ inicial, cats, onCerrar, guardar, borrar }) {
  const [g, setG] = useState(inicial)
  const [ocupado, setOcupado] = useState(false)
  const c = (k) => (v) => setG((x) => ({ ...x, [k]: v }))
  const valido = g.fecha && num(g.valor) > 0
  const hacer = async (fn) => {
    setOcupado(true)
    try {
      await fn()
      onCerrar()
    } catch (e) {
      alert(e.message)
      setOcupado(false)
    }
  }
  return (
    <Modal
      titulo={g.id ? 'Editar gasto' : 'Nuevo gasto'}
      onCerrar={onCerrar}
      pie={
        <>
          {g.id && <button className="boton peligro" disabled={ocupado} onClick={() => confirmar('¿Borrar este gasto?') && hacer(() => borrar('gastos', g.id))}>Borrar</button>}
          <span className="espacio" />
          <button className="boton" onClick={onCerrar}>Cancelar</button>
          <button className="boton primario" disabled={!valido || ocupado} onClick={() => hacer(() => guardar('gastos', g))}>Guardar</button>
        </>
      }
    >
      <div className="rejilla">
        <Campo etiqueta="Fecha"><input type="date" value={g.fecha} onChange={(e) => c('fecha')(e.target.value)} /></Campo>
        <Campo etiqueta="Valor"><Numero valor={g.valor} onCambio={c('valor')} placeholder="$" autoFocus /></Campo>
        <Campo etiqueta="Categoría"><Selector valor={g.categoria} onCambio={c('categoria')} opciones={cats.includes(g.categoria) || !g.categoria ? cats : [g.categoria, ...cats]} /></Campo>
        <Campo etiqueta="Descripción"><Texto valor={g.descripcion} onCambio={c('descripcion')} /></Campo>
      </div>
    </Modal>
  )
}
