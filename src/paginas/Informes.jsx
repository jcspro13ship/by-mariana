import { useState } from 'react'
import { useDatos } from '../datos'
import { informe, pesos, pct, hoy, mesDe, nombreMes } from '../calculos'
import { Selector, Tarjeta } from '../ui'

const MES_CORTO = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']

function ultimosMeses(n) {
  const out = []
  const d = new Date()
  d.setDate(1)
  for (let i = 0; i < n; i++) {
    out.unshift(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`)
    d.setMonth(d.getMonth() - 1)
  }
  return out
}

function Grafica({ datos }) {
  const max = Math.max(1, ...datos.map((d) => Math.max(d.ventas, Math.abs(d.utilidad))))
  const alto = 160
  const ancho = 100 / datos.length
  return (
    <div className="grafica">
      <svg viewBox={`0 0 100 ${alto + 18}`} preserveAspectRatio="none" role="img" aria-label="Ventas y ganancia por mes">
        {datos.map((d, i) => {
          const hv = (d.ventas / max) * alto
          const hu = (Math.max(0, d.utilidad) / max) * alto
          const x = i * ancho
          return (
            <g key={d.mes}>
              <title>{`${nombreMes(d.mes)}: ventas ${pesos(d.ventas)}, ganancia ${pesos(d.utilidad)}`}</title>
              <rect x={x + ancho * 0.15} y={alto - hv} width={ancho * 0.34} height={hv} rx="0.8" className="barra-ventas" />
              <rect x={x + ancho * 0.51} y={alto - hu} width={ancho * 0.34} height={hu} rx="0.8" className={d.utilidad < 0 ? 'barra-perdida' : 'barra-utilidad'} />
              {d.utilidad < 0 && <rect x={x + ancho * 0.51} y={alto - 2} width={ancho * 0.34} height="2" className="barra-perdida" />}
            </g>
          )
        })}
        <line x1="0" x2="100" y1={alto} y2={alto} className="eje" />
      </svg>
      <div className="etiquetas-meses">
        {datos.map((d) => <span key={d.mes}>{MES_CORTO[Number(d.mes.slice(5)) - 1]}</span>)}
      </div>
      <div className="leyenda"><span className="l-ventas">Ventas</span><span className="l-utilidad">Ganancia del negocio</span></div>
    </div>
  )
}

export default function Informes() {
  const { db } = useDatos()
  const anios = [...new Set([hoy().slice(0, 4), ...db.ventas.map((v) => String(v.fecha).slice(0, 4))])].sort().reverse()
  const meses = [...new Set([mesDe(hoy()), ...db.ventas.map((v) => mesDe(v.fecha)), ...db.gastos.map((g) => mesDe(g.fecha))])].sort().reverse()
  const [periodo, setPeriodo] = useState(mesDe(hoy()))
  const opciones = [
    ...meses.map((m) => ({ v: m, t: nombreMes(m) })),
    ...anios.map((a) => ({ v: a, t: 'Todo el año ' + a })),
    { v: '*', t: 'Desde el inicio' },
  ]
  const filtro = periodo === '*' ? () => true : (f) => String(f || '').startsWith(periodo)
  const r = informe(db.ventas, db.gastos, filtro)
  const serie = ultimosMeses(12).map((m) => {
    const x = informe(db.ventas, db.gastos, (f) => mesDe(f) === m)
    return { mes: m, ventas: x.ventas, utilidad: x.utilidadNeta }
  })
  const productos = Object.entries(r.porProducto).sort((a, b) => b[1].utilidad - a[1].utilidad)
  const canales = Object.entries(r.porCanal).sort((a, b) => b[1].ventas - a[1].ventas)
  const gastos = Object.entries(r.porGasto).sort((a, b) => b[1] - a[1])

  return (
    <section>
      <div className="titulo-pagina">
        <div>
          <h1>Rentabilidad</h1>
          <p>Cuánto vendes, cuánto cuesta y cuánto gana el negocio.</p>
        </div>
        <Selector valor={periodo} onCambio={setPeriodo} opciones={opciones} />
      </div>

      <div className="kpis">
        <Tarjeta titulo="Ventas" valor={pesos(r.ventas)} detalle={`${r.cantidad} venta(s)`} />
        <Tarjeta titulo="Ganancia del negocio" valor={pesos(r.utilidadNeta)} detalle={'margen neto ' + pct(r.margenNeto)} tono={r.utilidadNeta < 0 ? 'rojo' : 'verde'} />
        <Tarjeta titulo="Lo que te queda a ti" valor={pesos(r.paraMariana)} detalle="mano de obra + ganancia" tono="lila" />
      </div>

      <div className="dos-columnas">
        <div className="panel">
          <h3>Estado de resultados</h3>
          <div className="lineas-total grande">
            <div><span>Ventas (sin envíos)</span><span>{pesos(r.ventas)}</span></div>
            <div className="menos"><span>− Materiales y otros costos</span><span>{pesos(r.costoMateriales)}</span></div>
            <div className="menos"><span>− Tu mano de obra</span><span>{pesos(r.manoObra)}</span></div>
            <div className="sub"><span>= Ganancia bruta</span><span>{pesos(r.utilidadBruta)} <small>({pct(r.margenBruto)})</small></span></div>
            <div className="menos"><span>− Gastos del negocio</span><span>{pesos(r.gastos)}</span></div>
            <div className="total"><span>= Ganancia del negocio</span><span className={r.utilidadNeta < 0 ? 'rojo' : ''}>{pesos(r.utilidadNeta)}</span></div>
          </div>
          <p className="gris pequeno">
            Tu mano de obra se cuenta como costo (es tu sueldo). Si la ganancia del negocio es positiva, el negocio paga tu trabajo y además deja ganancia.
          </p>
        </div>
        <div className="panel">
          <h3>Últimos 12 meses</h3>
          <Grafica datos={serie} />
        </div>
      </div>

      <div className="panel">
        <h3>¿Qué productos dejan más ganancia?</h3>
        {productos.length ? (
          <div className="tabla-envoltura">
            <table className="tabla">
              <thead><tr><th>Producto</th><th className="num">Unidades</th><th className="num">Ventas</th><th className="num">Ganancia</th><th className="num">Margen</th></tr></thead>
              <tbody>
                {productos.map(([n, p]) => (
                  <tr key={n}><td>{n}</td><td className="num">{p.unidades}</td><td className="num">{pesos(p.ventas)}</td><td className={'num' + (p.utilidad < 0 ? ' rojo' : '')}>{pesos(p.utilidad)}</td><td className="num">{pct(p.ventas ? p.utilidad / p.ventas : 0)}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p className="gris">Sin ventas en este periodo.</p>}
      </div>

      <div className="dos-columnas">
        <div className="panel">
          <h3>Por canal de venta</h3>
          {canales.length ? (
            <table className="tabla">
              <thead><tr><th>Canal</th><th className="num">Ventas</th><th className="num">Ganancia</th></tr></thead>
              <tbody>{canales.map(([n, c]) => <tr key={n}><td>{n} <small className="gris">({c.cantidad})</small></td><td className="num">{pesos(c.ventas)}</td><td className="num">{pesos(c.utilidad)}</td></tr>)}</tbody>
            </table>
          ) : <p className="gris">Sin ventas en este periodo.</p>}
        </div>
        <div className="panel">
          <h3>Gastos por categoría</h3>
          {gastos.length ? (
            <table className="tabla">
              <tbody>{gastos.map(([n, v]) => <tr key={n}><td>{n}</td><td className="num">{pesos(v)}</td></tr>)}</tbody>
            </table>
          ) : <p className="gris">Sin gastos en este periodo.</p>}
        </div>
      </div>
    </section>
  )
}
