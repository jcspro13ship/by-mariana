import { useState } from 'react'
import { useDatos } from '../datos'
import { precios, costear, pesos, pct, num, nuevoId, lista as listaConfig, niveles } from '../calculos'
import { Modal, Campo, Texto, Numero, Selector, Vacio, ChipMargen, confirmar, PdfListo } from '../ui'
import { pdfListaPrecios } from '../pdf'

const nuevaVariante = () => ({ id: nuevoId('var'), nombre: '', horas: '', otros: '', precio_manual: '', stock: '', materiales: [] })

export default function Productos() {
  const { db, guardar, borrar } = useDatos()
  const [editando, setEditando] = useState(null)
  const [cat, setCat] = useState('')
  const [buscar, setBuscar] = useState('')
  const [verInactivos, setVerInactivos] = useState(false)
  const [pidiendoLista, setPidiendoLista] = useState(false)
  const [pdfListo, setPdfListo] = useState(null)
  const { config, materiales } = db

  const cats = [...new Set(db.productos.map((p) => p.categoria).filter(Boolean))].sort()
  const lista = db.productos
    .filter((p) => verInactivos || p.activo !== 'no')
    .filter((p) => !cat || p.categoria === cat)
    .filter((p) => p.nombre.toLowerCase().includes(buscar.toLowerCase()))
    .sort((a, b) => a.nombre.localeCompare(b.nombre))
  const nombresNiveles = [{ id: 'publico', nombre: 'Público' }, ...niveles(config)]

  return (
    <section>
      <div className="titulo-pagina">
        <div>
          <h1>Productos</h1>
          <p>Costo, precio al público y precios para distribuidores de cada amigurumi.</p>
        </div>
        <div className="acciones">
          {db.productos.length > 0 && <button className="boton" onClick={() => setPidiendoLista(true)}>Lista de precios PDF</button>}
          <button className="boton primario" onClick={() => setEditando({ activo: 'si', margen: '', variantes: [{ ...nuevaVariante(), nombre: 'Único' }] })}>+ Producto</button>
        </div>
      </div>

      {db.productos.length > 0 && (
        <div className="filtros">
          <input className="buscador" placeholder="Buscar producto…" value={buscar} onChange={(e) => setBuscar(e.target.value)} />
          <div className="pastillas">
            <button className={!cat ? 'activa' : ''} onClick={() => setCat('')}>Todos</button>
            {cats.map((c) => <button key={c} className={cat === c ? 'activa' : ''} onClick={() => setCat(c)}>{c}</button>)}
          </div>
          <label className="check"><input type="checkbox" checked={verInactivos} onChange={(e) => setVerInactivos(e.target.checked)} /> Ver inactivos</label>
        </div>
      )}

      {db.productos.length === 0 ? (
        <Vacio icono="🧸" titulo="Aún no hay productos" texto={materiales.length ? 'Crea tu primer amigurumi con sus materiales y horas de tejido.' : 'Primero registra tus materiales (hilo, relleno, ojos…) en la pestaña Materiales.'}>
          {materiales.length ? (
            <button className="boton primario" onClick={() => setEditando({ activo: 'si', margen: '', variantes: [{ ...nuevaVariante(), nombre: 'Único' }] })}>Crear producto</button>
          ) : (
            <a className="boton primario" href="#/materiales">Ir a Materiales</a>
          )}
        </Vacio>
      ) : (
        <div className="cuadricula-productos">
          {lista.map((p) => (
            <article key={p.id} className={'producto' + (p.activo === 'no' ? ' inactivo' : '')} onClick={() => setEditando(p)}>
              <header>
                {p.foto_url ? <img src={p.foto_url} alt="" /> : <div className="sin-foto">🧸</div>}
                <div>
                  <h3>{p.nombre}</h3>
                  <small className="gris">{p.categoria}{p.activo === 'no' ? ' · inactivo' : ''}</small>
                </div>
              </header>
              {(p.variantes || []).map((v) => {
                const pr = precios(p, v, materiales, config)
                return (
                  <div key={v.id} className="variante-resumen">
                    {(p.variantes.length > 1 || v.nombre !== 'Único') && (
                      <div className="nombre-var">
                        {v.nombre}
                        {v.stock !== '' && v.stock != null && <span className={'stock' + (num(v.stock) <= 0 ? ' agotado' : '')}>{num(v.stock)} en stock</span>}
                      </div>
                    )}
                    <table className="mini">
                      <tbody>
                        <tr><td>Costo</td><td className="num">{pesos(pr.costo.costo)}</td><td /></tr>
                        {pr.lista.map((l) => (
                          <tr key={l.id} className={l.id === 'publico' ? 'fuerte' : ''}>
                            <td>{l.nombre}{l.descuento ? ` (−${l.descuento} %)` : ''}</td>
                            <td className="num">{pesos(l.precio)}</td>
                            <td><ChipMargen margen={l.margen} estado={l.estado} /></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )
              })}
            </article>
          ))}
        </div>
      )}

      {editando && (
        <EditorProducto
          inicial={editando}
          categorias={[...new Set([...listaConfig(config, 'categorias_producto'), ...cats])]}
          onCerrar={() => setEditando(null)}
          onGuardar={async (p) => {
            await guardar('productos', p)
            setEditando(null)
          }}
          onBorrar={async () => {
            await borrar('productos', editando.id)
            setEditando(null)
          }}
        />
      )}
      {pidiendoLista && (
        <Modal titulo="Lista de precios en PDF" onCerrar={() => setPidiendoLista(false)}>
          <p>¿Para quién es la lista?</p>
          <div className="botones-columna">
            {nombresNiveles.map((n) => (
              <button key={n.id} className="boton" onClick={() => { setPidiendoLista(false); setPdfListo(pdfListaPrecios(db, n.id)) }}>
                {n.nombre}{n.descuento ? ` (−${n.descuento} %)` : ''}
              </button>
            ))}
          </div>
        </Modal>
      )}
      {pdfListo && <PdfListo archivo={pdfListo} onCerrar={() => setPdfListo(null)} />}
    </section>
  )
}

function EditorProducto({ inicial, categorias, onCerrar, onGuardar, onBorrar }) {
  const { db } = useDatos()
  const { config, materiales } = db
  const [p, setP] = useState(() => JSON.parse(JSON.stringify(inicial)))
  const [ocupado, setOcupado] = useState(false)
  const c = (k) => (v) => setP((x) => ({ ...x, [k]: v }))
  const cambiarVar = (i, cambios) => setP((x) => ({ ...x, variantes: x.variantes.map((v, j) => (j === i ? { ...v, ...cambios } : v)) }))

  const valido = p.nombre?.trim() && p.variantes.length > 0 && p.variantes.every((v) => v.nombre?.trim())
  const ok = async () => {
    setOcupado(true)
    try {
      await onGuardar({ ...p, nombre: p.nombre.trim() })
    } catch (e) {
      alert(e.message)
      setOcupado(false)
    }
  }

  return (
    <Modal
      ancho
      titulo={p.id ? p.nombre || 'Producto' : 'Nuevo producto'}
      onCerrar={onCerrar}
      pie={
        <>
          {p.id && <button className="boton peligro" disabled={ocupado} onClick={() => confirmar('¿Borrar este producto? Las ventas ya registradas no se afectan.') && onBorrar()}>Borrar</button>}
          <span className="espacio" />
          <button className="boton" onClick={onCerrar}>Cancelar</button>
          <button className="boton primario" disabled={!valido || ocupado} onClick={ok}>Guardar</button>
        </>
      }
    >
      <div className="rejilla">
        <Campo etiqueta="Nombre" ancho="doble"><Texto valor={p.nombre} onCambio={c('nombre')} placeholder="Ej: Conejita con vestido" autoFocus={!p.id} /></Campo>
        <Campo etiqueta="Categoría">
          <input list="lista-categorias" value={p.categoria || ''} onChange={(e) => c('categoria')(e.target.value)} />
          <datalist id="lista-categorias">{categorias.map((x) => <option key={x} value={x} />)}</datalist>
        </Campo>
        <Campo etiqueta="Margen propio %" ayuda={`Vacío = el general (${config.margen} %)`}><Numero valor={p.margen} onCambio={c('margen')} placeholder={config.margen} /></Campo>
        <Campo etiqueta="Descripción" ancho="doble"><Texto valor={p.descripcion} onCambio={c('descripcion')} /></Campo>
        <Campo etiqueta="Foto (enlace, opcional)"><Texto valor={p.foto_url} onCambio={c('foto_url')} placeholder="https://…" /></Campo>
        <Campo etiqueta="Estado"><Selector valor={p.activo} onCambio={c('activo')} opciones={[{ v: 'si', t: 'Activo' }, { v: 'no', t: 'Inactivo (no se ofrece)' }]} /></Campo>
      </div>

      <h3 className="subtitulo">Tamaños y costos</h3>
      <p className="gris pequeno">Si el producto viene en varios tamaños, agrega uno por cada tamaño: cada uno tiene sus propios materiales, horas y precio.</p>

      {p.variantes.map((v, i) => (
        <EditorVariante
          key={v.id}
          producto={p}
          v={v}
          materiales={materiales}
          config={config}
          unica={p.variantes.length === 1}
          onCambio={(cambios) => cambiarVar(i, cambios)}
          onQuitar={() => confirmar('¿Quitar este tamaño?') && setP((x) => ({ ...x, variantes: x.variantes.filter((_, j) => j !== i) }))}
          onDuplicar={() => setP((x) => ({ ...x, variantes: [...x.variantes, { ...JSON.parse(JSON.stringify(v)), id: nuevoId('var'), nombre: v.nombre + ' (copia)' }] }))}
        />
      ))}
      <button className="boton" onClick={() => setP((x) => ({ ...x, variantes: [...x.variantes, nuevaVariante()] }))}>+ Otro tamaño</button>
    </Modal>
  )
}

function EditorVariante({ producto, v, materiales, config, unica, onCambio, onQuitar, onDuplicar }) {
  const pr = precios(producto, v, materiales, config)
  const cst = costear(v, materiales, config)
  const cambiarLinea = (i, cambios) => onCambio({ materiales: v.materiales.map((l, j) => (j === i ? { ...l, ...cambios } : l)) })
  const opciones = materiales.slice().sort((a, b) => a.nombre.localeCompare(b.nombre)).map((m) => ({ v: m.id, t: `${m.nombre} (${m.unidad})` }))

  return (
    <div className="caja-variante">
      <div className="rejilla">
        <Campo etiqueta="Tamaño o versión"><Texto valor={v.nombre} onCambio={(x) => onCambio({ nombre: x })} placeholder="Ej: Pequeño (15 cm)" /></Campo>
        <Campo etiqueta="Horas de tejido" ayuda={`Tu hora vale ${pesos(config.valor_hora)}`}><Numero valor={v.horas} onCambio={(x) => onCambio({ horas: x })} placeholder="Ej: 4,5" /></Campo>
        <Campo etiqueta="Otros costos $" ayuda="Lo que no esté en materiales"><Numero valor={v.otros} onCambio={(x) => onCambio({ otros: x })} /></Campo>
        <Campo etiqueta="En stock" ayuda="Vacío = se hace por encargo"><Numero valor={v.stock} onCambio={(x) => onCambio({ stock: x })} /></Campo>
      </div>

      <div className="materiales-variante">
        <strong className="pequeno">Materiales que lleva</strong>
        {v.materiales.map((l, i) => {
          const linea = cst.lineas[i]
          return (
            <div key={i} className="linea-material">
              <Selector valor={l.material_id} onCambio={(x) => cambiarLinea(i, { material_id: x })} opciones={opciones} vacio="Elegir material…" />
              <Numero valor={l.cantidad} onCambio={(x) => cambiarLinea(i, { cantidad: x })} placeholder="Cant." />
              <span className="unidad">{linea?.unidad}</span>
              <span className="num">{pesos(linea?.costo || 0)}</span>
              <button className="quitar" aria-label="Quitar" onClick={() => onCambio({ materiales: v.materiales.filter((_, j) => j !== i) })}>×</button>
            </div>
          )
        })}
        <button className="boton chico" onClick={() => onCambio({ materiales: [...v.materiales, { material_id: '', cantidad: '' }] })} disabled={!materiales.length}>
          + Material
        </button>
        {!materiales.length && <small className="gris"> Primero registra materiales en la pestaña Materiales.</small>}
      </div>

      <div className="desglose">
        <div className="costos">
          <div><span>Materiales</span><span>{pesos(cst.materiales)}</span></div>
          {cst.otros > 0 && <div><span>Otros costos</span><span>{pesos(cst.otros)}</span></div>}
          <div><span>Mano de obra ({num(v.horas)} h)</span><span>{pesos(cst.manoObra)}</span></div>
          <div><span>Gastos del negocio ({config.gastos_pct} %)</span><span>{pesos(cst.indirectos)}</span></div>
          <div className="total"><span>Costo total</span><span>{pesos(cst.costo)}</span></div>
        </div>
        <div className="precios">
          <div className="sugerido">
            Precio sugerido con {pct(pr.margenObjetivo)} de margen: <strong>{pesos(pr.sugerido)}</strong>
          </div>
          <Campo etiqueta="Precio al público que vas a cobrar" ayuda="Vacío = usa el sugerido">
            <Numero valor={v.precio_manual} onCambio={(x) => onCambio({ precio_manual: x })} placeholder={String(pr.sugerido)} />
          </Campo>
          <table className="mini">
            <tbody>
              {pr.lista.map((l) => (
                <tr key={l.id} className={l.id === 'publico' ? 'fuerte' : ''}>
                  <td>{l.nombre}{l.descuento ? ` (−${l.descuento} %)` : ''}</td>
                  <td className="num">{pesos(l.precio)}</td>
                  <td className="num gris">gana {pesos(l.precio - cst.costo)}</td>
                  <td><ChipMargen margen={l.margen} estado={l.estado} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <div className="acciones-variante">
        <button className="enlace" onClick={onDuplicar}>Duplicar tamaño</button>
        {!unica && <button className="enlace rojo" onClick={onQuitar}>Quitar tamaño</button>}
      </div>
    </div>
  )
}
