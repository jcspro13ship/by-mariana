# App de costos y ventas de By Mariana Crochet

Regalo de JCS Consultoría Developments para Mariana (emprendimiento de amigurumis tejidos en crochet).
Responder siempre en español. Juan Carlos no es desarrollador: guiarlo paso a paso. Nunca manejar contraseñas.

## Qué hace
Costeo (materiales + horas × valor hora + % gastos), precio al público por margen sobre el precio
(costo ÷ (1 − margen), redondeado hacia arriba), listas de distribuidor/punto de venta como descuento sobre el
precio público, cotizaciones en PDF (jsPDF) por WhatsApp, ventas con inventario, gastos y rentabilidad.
Pago 100 % de contado. Mariana no es responsable de IVA.

## Stack
- React 18 + Vite 5, sin router (navegación por hash en `App.jsx`). Base `./`.
- Datos: `src/datos.jsx`. Si `SHEETS_API_URL` (en `src/config.js`) está vacía, guarda en localStorage; si no, usa el Apps Script.
- `apps-script/Code.gs`: API sobre el Sheet (doPost con token; contraseña en propiedades del script con hash y sal,
  se crea desde el menú del Sheet "By Mariana → Crear o cambiar contraseña"). Todo se guarda como texto (formato `@`).
- Probar: launch "by-mariana" (`~/.bymariana-dev.sh`, puerto 5177). Datos de ejemplo: abrir con `?demo` sin datos guardados.
- Node: `export PATH="$HOME/.nvm/versions/node/v24.19.0/bin:$PATH"`.

## Enlaces
- Google Sheet (cuenta de Juan Carlos): "By Mariana · Base de datos de costos y ventas",
  ID `15G9ES7Od4-9EZLRl-SOyOEi5oc88ZQEgy15tCPzd0pM`
- Publicación prevista: repo `jcspro13ship/by-mariana`, GitHub Pages (`npm run deploy`). Pendiente.

## Reglas
- Los gastos NO deben incluir compras de materiales (ya están en el costo de cada venta).
- La mano de obra cuenta como costo; "lo que te queda a ti" = mano de obra + ganancia neta.
- Cada cambio de Code.gs: pegarlo en el editor del Sheet, subir `VERSION` y publicar una versión nueva de la implementación.
