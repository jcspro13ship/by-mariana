// Datos de ejemplo (solo para mostrar la app: abrir con ?demo cuando no hay datos guardados).
import { CONFIG_INICIAL } from './config'

export function datosDeEjemplo() {
  const materiales = [
    { id: 'mat_hilo', nombre: 'Hilo algodón (rosado, blanco, lila…)', unidad: 'g', cantidad_presentacion: '100', precio_presentacion: '12000', proveedor: 'Hilos y Lanas' },
    { id: 'mat_relleno', nombre: 'Relleno siliconado', unidad: 'g', cantidad_presentacion: '500', precio_presentacion: '14000', proveedor: '' },
    { id: 'mat_ojos', nombre: 'Ojos de seguridad 10 mm', unidad: 'unidad', cantidad_presentacion: '20', precio_presentacion: '6000', proveedor: '' },
    { id: 'mat_empaque', nombre: 'Bolsa + etiqueta + tarjeta', unidad: 'unidad', cantidad_presentacion: '1', precio_presentacion: '1500', proveedor: '' },
    { id: 'mat_argolla', nombre: 'Argolla de llavero', unidad: 'unidad', cantidad_presentacion: '50', precio_presentacion: '15000', proveedor: '' },
  ]
  const v = (id, nombre, horas, hilo, relleno, extra = [], stock = '') => ({
    id,
    nombre,
    horas: String(horas),
    otros: '',
    precio_manual: '',
    stock,
    materiales: [
      { material_id: 'mat_hilo', cantidad: String(hilo) },
      { material_id: 'mat_relleno', cantidad: String(relleno) },
      { material_id: 'mat_ojos', cantidad: '2' },
      { material_id: 'mat_empaque', cantidad: '1' },
      ...extra,
    ],
  })
  const productos = [
    { id: 'pro_conejo', nombre: 'Conejita con vestido', categoria: 'Amigurumis', descripcion: 'Conejita tejida a mano con vestido de flores.', margen: '', activo: 'si',
      variantes: [v('var_c1', 'Pequeña (15 cm)', 4, 60, 30, [], '2'), v('var_c2', 'Grande (25 cm)', 7, 130, 70, [], '1')] },
    { id: 'pro_osito', nombre: 'Osito dormilón', categoria: 'Amigurumis', descripcion: 'Osito con gorro de dormir.', margen: '', activo: 'si',
      variantes: [v('var_o1', 'Único (20 cm)', 6, 110, 60)] },
    { id: 'pro_llavero', nombre: 'Llavero mini pulpito', categoria: 'Llaveros', descripcion: 'Pulpito mini para llaves o bolso.', margen: '50', activo: 'si',
      variantes: [{ ...v('var_l1', 'Único', 1, 12, 5, [{ material_id: 'mat_argolla', cantidad: '1' }], '6'), precio_manual: '' }] },
  ]
  const item = (pid, vid, nombre, cantidad, precio, mat, mo) => ({ producto_id: pid, variante_id: vid, nombre, cantidad: String(cantidad), precio: String(precio), costo_materiales: String(mat), costo_mano_obra: String(mo) })
  const conejoP = item('pro_conejo', 'var_c1', 'Conejita con vestido · Pequeña (15 cm)', 1, 63000, 9890, 32000)
  const osito = item('pro_osito', 'var_o1', 'Osito dormilón · Único (20 cm)', 1, 98000, 17780, 48000)
  const llavero = (c, p) => item('pro_llavero', 'var_l1', 'Llavero mini pulpito · Único', c, p, 3940, 8000)
  const venta = (numero, fecha, canal, metodo, cliente, items, tipo = 'publico') => {
    const subtotal = items.reduce((s, i) => s + i.cantidad * i.precio, 0)
    return { id: 'ven_' + numero, numero, fecha, estado: 'Pagada', canal, metodo_pago: metodo, cliente, telefono: '', tipo_precio: tipo, items, descuento: '0', envio: '0', total: String(subtotal), notas: '', stock_descontado: [] }
  }
  const ventas = [
    venta('VEN-2026-001', '2026-10-05', 'Instagram', 'Nequi', 'Laura Gómez', [conejoP]),
    venta('VEN-2026-002', '2026-10-19', 'Feria', 'Efectivo', 'Cliente feria', [llavero(4, 25000)]),
    venta('VEN-2026-003', '2026-11-02', 'WhatsApp', 'Transferencia', 'Paola Ruiz', [osito, llavero(1, 25000)]),
    venta('VEN-2026-004', '2026-11-20', 'Distribuidor', 'Transferencia', 'Tienda Dulce Hogar', [{ ...conejoP, cantidad: '3', precio: '44000' }], 'distribuidor'),
    venta('VEN-2026-005', '2026-12-01', 'Instagram', 'Nequi', 'Andrea Mejía', [osito]),
  ]
  const gastos = [
    { id: 'gas_1', fecha: '2026-10-10', categoria: 'Publicidad', descripcion: 'Pauta Instagram', valor: '30000' },
    { id: 'gas_2', fecha: '2026-10-19', categoria: 'Ferias', descripcion: 'Stand feria artesanal', valor: '40000' },
    { id: 'gas_3', fecha: '2026-11-15', categoria: 'Transporte', descripcion: 'Envíos del mes', valor: '18000' },
    { id: 'gas_4', fecha: '2026-12-01', categoria: 'Internet y celular', descripcion: 'Plan celular (parte del negocio)', valor: '25000' },
  ]
  const cotizaciones = [
    { id: 'cot_1', numero: 'COT-2026-001', fecha: '2026-11-28', estado: 'Pendiente', cliente: 'Jardín Infantil Pasitos', telefono: '3001234567', tipo_precio: 'publico', items: [{ ...llavero(20, 25000) }], descuento: '50000', envio: '0', total: '450000', validez_dias: '15', notas: 'Llaveros para recordatorio de grado' },
  ]
  return { config: { ...CONFIG_INICIAL, telefono: '300 000 0000', instagram: '@bymariana.crochet', ciudad: 'Cali' }, materiales, productos, ventas, gastos, cotizaciones }
}
