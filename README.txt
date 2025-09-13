Dinamita POS · Módulo Ventas (demo)
------------------------------------

Qué incluye
- Interfaz de ventas con carrito.
- Toma productos desde localStorage['productos'] (o carga 3 de ejemplo).
- Al cobrar:
  1) Descuenta stock del producto.
  2) Registra movimiento de venta:
     - Si existe window.registrarMovimientoVentaDesdeTPV(payload), la usa (enlace con Inventario).
     - Si no existe, guarda en localStorage['movimientos'] (fallback).
  3) Abre ticket imprimible en nueva ventana.

Cómo probar
1) Abra index.html en el navegador del teléfono.
2) Agregue productos al carrito y pulse "Cobrar".
3) Verifique en Inventario/Movimientos que aparezca la salida (si está en la misma app y expone la función global).
