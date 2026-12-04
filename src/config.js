// URL /exec de la implementación del Apps Script (Google Sheet de Mariana).
// Vacía = la app guarda todo en este navegador (modo local, sin sincronizar entre equipos).
export const SHEETS_API_URL = 'https://script.google.com/macros/s/AKfycbzFsclR5R22WGnFsIGFy7ZjAsCldN8JqRd-WXoTMP0X_CLlUgPJTO4Ibyj6vhl4SozT/exec'

export const CONFIG_INICIAL = {
  negocio: 'By Mariana Crochet',
  responsable: 'Mariana',
  documento: '',
  telefono: '',
  instagram: '',
  ciudad: '',
  valor_hora: '8000',
  gastos_pct: '10',
  margen: '40',
  margen_minimo: '15',
  redondeo: '1000',
  niveles: JSON.stringify([
    { id: 'distribuidor', nombre: 'Distribuidor', descuento: 30 },
    { id: 'punto', nombre: 'Punto de venta', descuento: 20 },
  ]),
  canales: 'Directo, WhatsApp, Instagram, Feria, Distribuidor, Punto de venta',
  metodos_pago: 'Efectivo, Nequi, Daviplata, Transferencia, Tarjeta',
  categorias_gasto: 'Publicidad, Transporte, Empaques y etiquetas, Herramientas, Ferias, Internet y celular, Otros',
  categorias_producto: 'Amigurumis, Llaveros, Accesorios',
  cotizacion_validez: '15',
  tiempo_entrega: '8 días hábiles después de confirmado el pedido',
  condiciones: 'Pago 100 % de contado al confirmar el pedido. Cada pieza es tejida a mano, por lo que puede tener pequeñas variaciones.',
}
