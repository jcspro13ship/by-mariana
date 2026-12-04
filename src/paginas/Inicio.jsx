import { useDatos } from '../datos'
import { informe, precios, pesos, pct, num, hoy, mesDe, nombreMes, sumarDias } from '../calculos'
import { Tarjeta } from '../ui'

export default function Inicio() {
  const { db } = useDatos()
  const mes = mesDe(hoy())
  const r = informe(db.ventas, db.gastos, (f) => mesDe(f) === mes)
  const pendientes = db.cotizaciones.filter((c) => c.estado === 'Pendiente' && sumarDias(c.fecha, c.validez_dias || db.config.cotizacion_validez) >= hoy())

  const alertas = []
  for (const p of db.productos.filter((x) => x.activo !== 'no')) {
    for (const v of p.variantes || []) {
      const pr = precios(p, v, db.materiales, db.config)
      const malo = pr.lista.find((l) => l.estado !== 'ok')
      const nombre = p.variantes.length > 1 || v.nombre !== 'Único' ? `${p.nombre} · ${v.nombre}` : p.nombre
      if (malo) alertas.push({ k: v.id + 'm', texto: `${nombre}: el precio ${malo.nombre.toLowerCase()} deja ${pct(malo.margen)} de margen`, tono: malo.estado })
      if (v.stock !== '' && v.stock != null && num(v.stock) <= 0) alertas.push({ k: v.id + 's', texto: `${nombre}: sin piezas en inventario`, tono: 'bajo' })
    }
  }
  const sinDatos = !db.materiales.length && !db.productos.length

  return (
    <section>
      <div className="saludo">
        <img src="./logo.jpg" alt="By Mariana Crochet" />
        <div>
          <h1>Hola, {db.config.responsable || 'Mariana'} 💕</h1>
          <p>Así va {nombreMes(mes)}.</p>
        </div>
      </div>

      {sinDatos && (
        <div className="pasos">
          <h3>Para empezar</h3>
          <ol>
            <li><a href="#/ajustes">Revisa en Ajustes</a> cuánto vale tu hora, tu margen y los descuentos para distribuidores.</li>
            <li><a href="#/materiales">Registra tus materiales</a> con el precio al que los compras.</li>
            <li><a href="#/productos">Crea tus productos</a>: materiales, horas de tejido, y la app te da el precio.</li>
            <li>Haz <a href="#/cotizaciones">cotizaciones</a> y registra tus <a href="#/ventas">ventas</a> y <a href="#/gastos">gastos</a>.</li>
          </ol>
        </div>
      )}

      <div className="kpis">
        <Tarjeta titulo="Ventas del mes" valor={pesos(r.ventas)} detalle={`${r.cantidad} venta(s)`} />
        <Tarjeta titulo="Ganancia del negocio" valor={pesos(r.utilidadNeta)} detalle={r.ventas ? 'margen neto ' + pct(r.margenNeto) : 'después de gastos'} tono={r.utilidadNeta < 0 ? 'rojo' : 'verde'} />
        <Tarjeta titulo="Lo que te queda a ti" valor={pesos(r.paraMariana)} detalle="tu mano de obra + la ganancia" tono="lila" />
        <Tarjeta titulo="Cotizaciones pendientes" valor={pendientes.length} detalle={pesos(pendientes.reduce((s, c) => s + num(c.total), 0))} />
      </div>

      <div className="atajos">
        <a className="boton primario" href="#/ventas">+ Venta</a>
        <a className="boton" href="#/cotizaciones">+ Cotización</a>
        <a className="boton" href="#/productos">+ Producto</a>
        <a className="boton" href="#/gastos">+ Gasto</a>
      </div>

      {alertas.length > 0 && (
        <div className="alertas">
          <h3>Para revisar</h3>
          <ul>
            {alertas.slice(0, 8).map((a) => (
              <li key={a.k} className={'alerta-' + a.tono}><a href="#/productos">{a.texto}</a></li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}
