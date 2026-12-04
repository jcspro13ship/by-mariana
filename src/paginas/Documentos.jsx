// Cotizaciones y ventas: comparten el mismo editor de ítems.
import { useEffect, useMemo, useState } from 'react'
import { useDatos } from '../datos'
import { ir } from '../App'
import { costear, precioPara, totales, pesos, pct, num, hoy, mesDe, nombreMes, fechaLarga, sumarDias, niveles, nombreTipo, lista as listaConfig } from '../calculos'
import { Modal, Campo, Texto, Numero, Selector, Vacio, Tarjeta, confirmar } from '../ui'
import { pdfCotizacion, compartirPdf } from '../pdf'

// ---------- Editor compartido ----------

function opcionesProductos(db) {
  const out = []
  for (const p of db.productos.filter((x) => x.activo !== 'no').sort((a, b) => a.nombre.localeCompare(b.nombre))) {
    for (const v of p.variantes || []) {
      const nombre = p.variantes.length > 1 || v.nombre !== 'Único' ? `${p.nombre} · ${v.nombre}` : p.nombre
      const stock = v.stock !== '' && v.stock != null ? ` (${num(v.stock)} en stock)` : ''
      out.push({ v: p.id + '|' + v.id, t: nombre + stock, nombre, p, var: v })
    }
  }
  return out
}

function itemDesde(db, op, tipo) {
  const { precio } = precioPara(op.p, op.var, db.materiales, db.config, tipo)
  const c = costear(op.var, db.materiales, db.config)
  return {
    producto_id: op.p.id,
    variante_id: op.var.id,
    nombre: op.nombre,
    cantidad: '1',
    precio: String(precio),
    costo_materiales: String(Math.round(c.costoReal)),
    costo_mano_obra: String(Math.round(c.manoObra)),
    nota: '',
  }
}

function EditorItems({ doc, setDoc, db }) {
  const opciones = useMemo(() => opcionesProductos(db), [db])
  const [elegido, setElegido] = useState('')
  const tipo = doc.tipo_precio || 'publico'
  const agregar = (valor) => {
    const op = opciones.find((o) => o.v === valor)
    if (!op) return
    setDoc((d) => ({ ...d, items: [...(d.items || []), itemDesde(db, op, tipo)] }))
    setElegido('')
  }
  const cambiar = (i, cambios) => setDoc((d) => ({ ...d, items: d.items.map((x, j) => (j === i ? { ...x, ...cambios } : x)) }))
  const cambiarTipo = (t) =>
    setDoc((d) => ({
      ...d,
      tipo_precio: t,
      items: (d.items || []).map((it) => {
        const op = opciones.find((o) => o.v === it.producto_id + '|' + it.variante_id)
        return op ? { ...it, precio: String(precioPara(op.p, op.var, db.materiales, db.config, t).precio) } : it
      }),
    }))

  return (
    <>
      <Campo etiqueta="Lista de precios">
        <Selector valor={tipo} onCambio={cambiarTipo} opciones={[{ v: 'publico', t: 'Público' }, ...niveles(db.config).map((n) => ({ v: n.id, t: `${n.nombre} (−${n.descuento} %)` }))]} />
      </Campo>
      <div className="items">
        {(doc.items || []).map((it, i) => {
          const costoU = num(it.costo_materiales) + num(it.costo_mano_obra)
          const m = num(it.precio) > 0 ? (num(it.precio) - costoU) / num(it.precio) : 0
          return (
            <div key={i} className="item">
              <div className="item-nombre">
                {it.producto_id ? <strong>{it.nombre}</strong> : <Texto valor={it.nombre} onCambio={(x) => cambiar(i, { nombre: x })} placeholder="Descripción del producto" />}
                <Texto valor={it.nota} onCambio={(x) => cambiar(i, { nota: x })} placeholder="Detalle: colores, nombre bordado…" className="nota" />
              </div>
              <label className="mini-campo"><span>Cant.</span><Numero valor={it.cantidad} onCambio={(x) => cambiar(i, { cantidad: x })} /></label>
              <label className="mini-campo"><span>Precio c/u</span><Numero valor={it.precio} onCambio={(x) => cambiar(i, { precio: x })} /></label>
              {!it.producto_id && <label className="mini-campo"><span>Costo c/u</span><Numero valor={it.costo_materiales} onCambio={(x) => cambiar(i, { costo_materiales: x })} /></label>}
              <div className="item-total">
                {pesos(num(it.cantidad) * num(it.precio))}
                <small className={m < num(db.config.margen_minimo) / 100 ? 'rojo' : 'gris'}>margen {pct(m)}</small>
              </div>
              <button className="quitar" aria-label="Quitar" onClick={() => setDoc((d) => ({ ...d, items: d.items.filter((_, j) => j !== i) }))}>×</button>
            </div>
          )
        })}
      </div>
      <div className="agregar-item">
        <Selector valor={elegido} onCambio={agregar} opciones={opciones} vacio={opciones.length ? '+ Agregar producto…' : 'No hay productos activos'} />
        <button className="boton chico" onClick={() => setDoc((d) => ({ ...d, items: [...(d.items || []), { nombre: '', cantidad: '1', precio: '', costo_materiales: '', costo_mano_obra: '0', nota: '' }] }))}>
          + Pieza especial
        </button>
      </div>
    </>
  )
}

function Totales({ doc, setDoc, mostrarGanancia = true }) {
  const t = totales(doc)
  return (
    <div className="bloque-totales">
      <div className="rejilla">
        <Campo etiqueta="Descuento $"><Numero valor={doc.descuento} onCambio={(x) => setDoc((d) => ({ ...d, descuento: x }))} /></Campo>
        <Campo etiqueta="Envío $" ayuda="Se cobra aparte, no cuenta como ganancia"><Numero valor={doc.envio} onCambio={(x) => setDoc((d) => ({ ...d, envio: x }))} /></Campo>
      </div>
      <div className="lineas-total">
        <div><span>Subtotal</span><span>{pesos(t.subtotal)}</span></div>
        {t.descuento > 0 && <div><span>Descuento</span><span>−{pesos(t.descuento)}</span></div>}
        {t.envio > 0 && <div><span>Envío</span><span>{pesos(t.envio)}</span></div>}
        <div className="total"><span>Total</span><span>{pesos(t.total)}</span></div>
        {mostrarGanancia && (
          <div className="ganancia">
            <span>Ganancia (después de materiales y tu mano de obra)</span>
            <span className={t.utilidad < 0 ? 'rojo' : ''}>{pesos(t.utilidad)}</span>
          </div>
        )}
      </div>
    </div>
  )
}

function DatosCliente({ doc, setDoc }) {
  return (
    <>
      <Campo etiqueta="Cliente"><Texto valor={doc.cliente} onCambio={(x) => setDoc((d) => ({ ...d, cliente: x }))} /></Campo>
      <Campo etiqueta="Celular"><Texto valor={doc.telefono} onCambio={(x) => setDoc((d) => ({ ...d, telefono: x }))} inputMode="tel" /></Campo>
    </>
  )
}

const telWa = (t) => {
  const d = String(t || '').replace(/\D/g, '')
  return d.length === 10 ? '57' + d : d
}

// ---------- Cotizaciones ----------

export function Cotizaciones() {
  const { db, guardar } = useDatos()
  const [editando, setEditando] = useState(null)
  const [filtro, setFiltro] = useState('Pendiente')
  const venceEl = (c) => sumarDias(c.fecha, c.validez_dias || db.config.cotizacion_validez)
  const estadoVisible = (c) => (c.estado === 'Pendiente' && venceEl(c) < hoy() ? 'Vencida' : c.estado)
  const lista = db.cotizaciones
    .filter((c) => !filtro || estadoVisible(c) === filtro)
    .sort((a, b) => String(b.numero).localeCompare(String(a.numero)))
  const nueva = () => setEditando({ fecha: hoy(), estado: 'Pendiente', tipo_precio: 'publico', items: [], descuento: '', envio: '', validez_dias: db.config.cotizacion_validez })

  return (
    <section>
      <div className="titulo-pagina">
        <div>
          <h1>Cotizaciones</h1>
          <p>Arma la cotización, descárgala en PDF o envíala por WhatsApp. Cuando la acepten, conviértela en venta.</p>
        </div>
        <button className="boton primario" onClick={nueva}>+ Cotización</button>
      </div>
      <div className="pastillas">
        {['Pendiente', 'Vencida', 'Vendida', 'Anulada', ''].map((e) => (
          <button key={e} className={filtro === e ? 'activa' : ''} onClick={() => setFiltro(e)}>{e || 'Todas'}</button>
        ))}
      </div>
      {lista.length === 0 ? (
        <Vacio icono="📝" titulo={db.cotizaciones.length ? 'No hay cotizaciones en este estado' : 'Aún no hay cotizaciones'}>
          {!db.cotizaciones.length && <button className="boton primario" onClick={nueva}>Crear la primera</button>}
        </Vacio>
      ) : (
        <div className="tabla-envoltura">
          <table className="tabla">
            <thead><tr><th>Número</th><th>Fecha</th><th>Cliente</th><th>Estado</th><th className="num">Total</th></tr></thead>
            <tbody>
              {lista.map((c) => (
                <tr key={c.id} className="clic" onClick={() => setEditando(c)}>
                  <td><strong>{c.numero}</strong></td>
                  <td>{c.fecha}</td>
                  <td>{c.cliente}</td>
                  <td><span className={'estado est-' + estadoVisible(c).toLowerCase()}>{estadoVisible(c)}</span></td>
                  <td className="num">{pesos(totales(c).total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {editando && (
        <EditorCotizacion
          inicial={editando}
          onCerrar={() => setEditando(null)}
          onGuardar={async (c) => {
            const f = await guardar('cotizaciones', { ...c, total: String(totales(c).total) })
            setEditando(f)
            return f
          }}
        />
      )}
    </section>
  )
}

function EditorCotizacion({ inicial, onCerrar, onGuardar }) {
  const { db } = useDatos()
  const [doc, setDoc] = useState(() => JSON.parse(JSON.stringify(inicial)))
  const [ocupado, setOcupado] = useState(false)
  const bloqueada = doc.estado === 'Vendida' || doc.estado === 'Anulada'
  const valido = (doc.items || []).length > 0 && doc.items.every((i) => i.nombre && num(i.cantidad) > 0)

  const guardarYDevolver = async (cambios = {}) => {
    setOcupado(true)
    try {
      const f = await onGuardar({ ...doc, ...cambios })
      setDoc(f)
      return f
    } catch (e) {
      alert(e.message)
    } finally {
      setOcupado(false)
    }
  }
  const pdf = async (compartir) => {
    const f = bloqueada ? doc : await guardarYDevolver()
    if (!f) return
    const archivo = pdfCotizacion(db.config, f)
    if (compartir) {
      const t = totales(f)
      const texto = `Hola${f.cliente ? ' ' + f.cliente.split(' ')[0] : ''} 💕 Te comparto la cotización ${f.numero} de ${db.config.negocio} por ${pesos(t.total)}. Quedo atenta a cualquier duda.`
      const enviado = await compartirPdf(archivo, texto)
      if (!enviado) window.open(`https://wa.me/${telWa(f.telefono)}?text=${encodeURIComponent(texto + ' (Te adjunto el PDF)')}`, '_blank')
    } else {
      archivo.doc.save(archivo.nombre)
    }
  }

  return (
    <Modal
      ancho
      titulo={doc.numero ? `Cotización ${doc.numero}` : 'Nueva cotización'}
      onCerrar={onCerrar}
      pie={
        <>
          {doc.id && doc.estado === 'Pendiente' && (
            <button className="boton peligro" disabled={ocupado} onClick={() => confirmar('¿Anular esta cotización?') && guardarYDevolver({ estado: 'Anulada' })}>Anular</button>
          )}
          {doc.estado === 'Anulada' && <button className="boton" onClick={() => guardarYDevolver({ estado: 'Pendiente' })}>Reactivar</button>}
          <span className="espacio" />
          <button className="boton" disabled={!valido || ocupado} onClick={() => pdf(false)}>PDF</button>
          <button className="boton whatsapp" disabled={!valido || ocupado} onClick={() => pdf(true)}>WhatsApp</button>
          {!bloqueada && <button className="boton" disabled={!valido || ocupado} onClick={() => guardarYDevolver()}>Guardar</button>}
          {doc.id && doc.estado === 'Pendiente' && (
            <button className="boton primario" disabled={!valido || ocupado} onClick={async () => { const f = await guardarYDevolver(); if (f) ir('ventas', 'desde/' + f.id) }}>Convertir en venta</button>
          )}
        </>
      }
    >
      {doc.estado === 'Vendida' && <p className="aviso">Esta cotización ya se convirtió en la venta {doc.venta}.</p>}
      <fieldset disabled={bloqueada} className="sin-borde">
        <div className="rejilla">
          <DatosCliente doc={doc} setDoc={setDoc} />
          <Campo etiqueta="Fecha"><input type="date" value={doc.fecha} onChange={(e) => setDoc((d) => ({ ...d, fecha: e.target.value }))} /></Campo>
          <Campo etiqueta="Válida por (días)" ayuda={doc.fecha ? 'Hasta el ' + fechaLarga(sumarDias(doc.fecha, doc.validez_dias)) : ''}><Numero valor={doc.validez_dias} onCambio={(x) => setDoc((d) => ({ ...d, validez_dias: x }))} /></Campo>
        </div>
        <EditorItems doc={doc} setDoc={setDoc} db={db} />
        <Totales doc={doc} setDoc={setDoc} />
        <Campo etiqueta="Notas para el cliente (salen en el PDF)" ancho="completo"><textarea rows={2} value={doc.notas || ''} onChange={(e) => setDoc((d) => ({ ...d, notas: e.target.value }))} /></Campo>
      </fieldset>
    </Modal>
  )
}

// ---------- Ventas ----------

export function Ventas({ param }) {
  const { db, guardar } = useDatos()
  const [editando, setEditando] = useState(null)
  const meses = [...new Set([mesDe(hoy()), ...db.ventas.map((v) => mesDe(v.fecha))])].sort().reverse()
  const [mes, setMes] = useState(mesDe(hoy()))
  const canales = listaConfig(db.config, 'canales')
  const metodos = listaConfig(db.config, 'metodos_pago')

  // Venta a partir de una cotización
  useEffect(() => {
    const m = /^desde\/(.+)$/.exec(param || '')
    if (!m) return
    const c = db.cotizaciones.find((x) => x.id === m[1])
    if (c && c.estado !== 'Vendida') {
      setEditando({
        fecha: hoy(), estado: 'Pagada', canal: canales[0] || '', metodo_pago: metodos[0] || '',
        cliente: c.cliente, telefono: c.telefono, tipo_precio: c.tipo_precio, items: JSON.parse(JSON.stringify(c.items || [])),
        descuento: c.descuento, envio: c.envio, cotizacion: c.numero, cotizacion_id: c.id, notas: '',
      })
    }
    history.replaceState(null, '', '#/ventas')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [param])

  const delMes = db.ventas.filter((v) => mesDe(v.fecha) === mes).sort((a, b) => String(b.numero).localeCompare(String(a.numero)))
  const validas = delMes.filter((v) => v.estado !== 'Anulada')
  const tot = validas.reduce((s, v) => { const t = totales(v); s.v += t.subtotal - t.descuento; s.u += t.utilidad; return s }, { v: 0, u: 0 })
  const nueva = () => setEditando({ fecha: hoy(), estado: 'Pagada', canal: canales[0] || '', metodo_pago: metodos[0] || '', tipo_precio: 'publico', items: [], descuento: '', envio: '' })

  return (
    <section>
      <div className="titulo-pagina">
        <div>
          <h1>Ventas</h1>
          <p>Registra cada venta pagada. Con esto se calcula cuánto gana el negocio.</p>
        </div>
        <button className="boton primario" onClick={nueva}>+ Venta</button>
      </div>
      <div className="filtros">
        <Selector valor={mes} onCambio={setMes} opciones={meses.map((m) => ({ v: m, t: nombreMes(m) }))} />
      </div>
      <div className="kpis">
        <Tarjeta titulo="Vendido en el mes" valor={pesos(tot.v)} detalle={`${validas.length} venta(s)`} />
        <Tarjeta titulo="Ganancia de las ventas" valor={pesos(tot.u)} detalle={tot.v ? 'margen ' + pct(tot.u / tot.v) : ''} tono="verde" />
      </div>
      {delMes.length === 0 ? (
        <Vacio icono="💰" titulo="No hay ventas en este mes"><button className="boton primario" onClick={nueva}>Registrar venta</button></Vacio>
      ) : (
        <div className="tabla-envoltura">
          <table className="tabla">
            <thead><tr><th>Número</th><th>Fecha</th><th>Cliente</th><th>Canal</th><th className="num">Total</th><th className="num">Ganancia</th></tr></thead>
            <tbody>
              {delMes.map((v) => {
                const t = totales(v)
                return (
                  <tr key={v.id} className={'clic' + (v.estado === 'Anulada' ? ' tachado' : '')} onClick={() => setEditando(v)}>
                    <td><strong>{v.numero}</strong>{v.estado === 'Anulada' && <span className="estado est-anulada">Anulada</span>}</td>
                    <td>{v.fecha}</td>
                    <td>{v.cliente}</td>
                    <td>{v.canal}{v.tipo_precio && v.tipo_precio !== 'publico' ? <small className="gris"> · {nombreTipo(v.tipo_precio, db.config)}</small> : ''}</td>
                    <td className="num">{pesos(t.total)}</td>
                    <td className={'num' + (t.utilidad < 0 ? ' rojo' : '')}>{pesos(t.utilidad)}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
      {editando && <EditorVenta inicial={editando} onCerrar={() => setEditando(null)} />}
    </section>
  )
}

function EditorVenta({ inicial, onCerrar }) {
  const { db, guardar } = useDatos()
  const [doc, setDoc] = useState(() => JSON.parse(JSON.stringify(inicial)))
  const [ocupado, setOcupado] = useState(false)
  const anulada = doc.estado === 'Anulada'
  const valido = (doc.items || []).length > 0 && doc.items.every((i) => i.nombre && num(i.cantidad) > 0) && doc.fecha

  // Mueve el inventario de las variantes con stock. signo -1 = sale, +1 = vuelve.
  const moverStock = async (movs, signo) => {
    const porProducto = {}
    for (const m of movs) (porProducto[m.producto_id] ||= []).push(m)
    for (const [pid, ms] of Object.entries(porProducto)) {
      const p = db.productos.find((x) => x.id === pid)
      if (!p) continue
      const variantes = p.variantes.map((v) => {
        const cant = ms.filter((m) => m.variante_id === v.id).reduce((s, m) => s + num(m.cantidad), 0)
        return cant && v.stock !== '' && v.stock != null ? { ...v, stock: String(num(v.stock) + signo * cant) } : v
      })
      await guardar('productos', { ...p, variantes })
    }
  }

  const registrar = async () => {
    setOcupado(true)
    try {
      const t = totales(doc)
      let fila = {
        ...doc,
        total: String(t.total),
        subtotal: String(t.subtotal),
        costo_materiales: String(Math.round(t.costoMateriales)),
        costo_mano_obra: String(Math.round(t.costoManoObra)),
        utilidad: String(Math.round(t.utilidad)),
      }
      const nueva = !doc.id
      if (nueva) {
        // Descontar inventario de las piezas que estaban hechas
        const movs = []
        for (const it of doc.items) {
          const p = db.productos.find((x) => x.id === it.producto_id)
          const v = p?.variantes?.find((x) => x.id === it.variante_id)
          if (v && v.stock !== '' && v.stock != null) movs.push({ producto_id: p.id, variante_id: v.id, cantidad: Math.min(num(it.cantidad), Math.max(0, num(v.stock))) })
        }
        fila.stock_descontado = movs.filter((m) => m.cantidad > 0)
      }
      const { cotizacion_id, ...sinId } = fila
      const f = await guardar('ventas', sinId)
      if (nueva && f.stock_descontado?.length) await moverStock(f.stock_descontado, -1)
      if (cotizacion_id) {
        const c = db.cotizaciones.find((x) => x.id === cotizacion_id)
        if (c) await guardar('cotizaciones', { ...c, estado: 'Vendida', venta: f.numero })
      }
      onCerrar()
    } catch (e) {
      alert(e.message)
      setOcupado(false)
    }
  }

  const anular = async () => {
    if (!confirmar('¿Anular esta venta? Deja de contar en la rentabilidad y las piezas que se descontaron vuelven al inventario.')) return
    setOcupado(true)
    try {
      if (doc.stock_descontado?.length) await moverStock(doc.stock_descontado, 1)
      await guardar('ventas', { ...doc, estado: 'Anulada', stock_descontado: [] })
      onCerrar()
    } catch (e) {
      alert(e.message)
      setOcupado(false)
    }
  }

  return (
    <Modal
      ancho
      titulo={doc.numero ? `Venta ${doc.numero}${anulada ? ' (anulada)' : ''}` : 'Nueva venta'}
      onCerrar={onCerrar}
      pie={
        <>
          {doc.id && !anulada && <button className="boton peligro" disabled={ocupado} onClick={anular}>Anular venta</button>}
          <span className="espacio" />
          <button className="boton" onClick={onCerrar}>Cerrar</button>
          {!anulada && <button className="boton primario" disabled={!valido || ocupado} onClick={registrar}>{doc.id ? 'Guardar cambios' : 'Registrar venta'}</button>}
        </>
      }
    >
      {doc.cotizacion && <p className="aviso">Viene de la cotización {doc.cotizacion}.</p>}
      <fieldset disabled={anulada} className="sin-borde">
        <div className="rejilla">
          <Campo etiqueta="Fecha"><input type="date" value={doc.fecha} onChange={(e) => setDoc((d) => ({ ...d, fecha: e.target.value }))} /></Campo>
          <Campo etiqueta="Canal"><Selector valor={doc.canal} onCambio={(x) => setDoc((d) => ({ ...d, canal: x }))} opciones={listaConfig(db.config, 'canales')} /></Campo>
          <Campo etiqueta="Forma de pago"><Selector valor={doc.metodo_pago} onCambio={(x) => setDoc((d) => ({ ...d, metodo_pago: x }))} opciones={listaConfig(db.config, 'metodos_pago')} /></Campo>
          <DatosCliente doc={doc} setDoc={setDoc} />
        </div>
        <EditorItems doc={doc} setDoc={setDoc} db={db} />
        <Totales doc={doc} setDoc={setDoc} />
        <Campo etiqueta="Notas internas" ancho="completo"><textarea rows={2} value={doc.notas || ''} onChange={(e) => setDoc((d) => ({ ...d, notas: e.target.value }))} /></Campo>
        {!doc.id && <p className="gris pequeno">Si alguna pieza estaba en inventario, se descuenta al registrar la venta.</p>}
      </fieldset>
    </Modal>
  )
}
