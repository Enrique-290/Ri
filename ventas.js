// ===== Utilidades de demo =====
const $ = (sel, ctx=document)=>ctx.querySelector(sel);
const $$ = (sel, ctx=document)=>Array.from(ctx.querySelectorAll(sel));

function money(n){ return new Intl.NumberFormat('es-MX',{style:'currency',currency:'MXN'}).format(n||0); }

function getLocal(key, def){
  try{ return JSON.parse(localStorage.getItem(key)) ?? def; }catch{ return def; }
}
function setLocal(key, val){ localStorage.setItem(key, JSON.stringify(val)); }

// Productos: se esperan en localStorage 'productos' con: id, nombre, precio, stock
// Si no hay, cargamos demo
const demoProductos=[
  {id:'p1', nombre:'Proteína whey 1kg', precio:550, stock:10},
  {id:'p2', nombre:'Guantes de gimnasio', precio:199, stock:5},
  {id:'p3', nombre:'Agua Bonafont 1lt', precio:14, stock:50},
];
let productos = getLocal('productos', null);
if(!productos || !productos.length){ productos = demoProductos; setLocal('productos', productos); }

let carrito = [];
const selProd = $('#producto');
const ipPrecio = $('#precio');
const ipQty = $('#qty');
const tbody = $('#tabla tbody');
const totalEl = $('#total');

function renderProductos(){
  selProd.innerHTML = productos.map(p=>`<option value="${p.id}" data-precio="${p.precio}" data-stock="${p.stock}">${p.nombre} — Stock: ${p.stock}</option>`).join('');
  if(productos.length){ ipPrecio.value = Number($('option', selProd).dataset.precio) || 0; }
}
renderProductos();

selProd.addEventListener('change', e=>{
  const opt = $('option:checked', selProd);
  ipPrecio.value = Number(opt?.dataset.precio||0);
});

$('#agregar').addEventListener('click', ()=>{
  const id = selProd.value;
  const p = productos.find(x=>x.id===id);
  const cant = Math.max(1, parseInt(ipQty.value||'1',10));
  const precio = Math.max(0, parseFloat(ipPrecio.value||'0'));
  if(!p) return alert('Selecciona un producto');
  if(cant > p.stock) return alert('No hay stock suficiente');
  const ya = carrito.find(x=>x.id===id && x.precio===precio);
  if(ya) ya.cantidad += cant;
  else carrito.push({id, nombre:p.nombre, precio, cantidad:cant});
  renderCarrito();
});

function renderCarrito(){
  tbody.innerHTML = carrito.map((i,idx)=>`
    <tr>
      <td>${i.nombre}</td>
      <td>${money(i.precio)}</td>
      <td>${i.cantidad}</td>
      <td>${money(i.precio*i.cantidad)}</td>
      <td><button data-i="${idx}" class="rm">Quitar</button></td>
    </tr>
  `).join('');
  $$('.rm').forEach(b=>b.onclick=()=>{ carrito.splice(parseInt(b.dataset.i,10),1); renderCarrito(); });
  const total = carrito.reduce((s,i)=>s+i.precio*i.cantidad,0);
  totalEl.textContent = money(total);
}

$('#cancelar').addEventListener('click', ()=>{ carrito=[]; renderCarrito(); });

$('#cobrar').addEventListener('click', ()=>{
  if(!carrito.length) return alert('El carrito está vacío');
  const folio = String(Date.now()).slice(-6);
  const fechaISO = new Date().toISOString();

  // 1) Descontar stock local
  carrito.forEach(item=>{
    const p = productos.find(x=>x.id===item.id);
    if(p) p.stock = Math.max(0, (p.stock||0) - item.cantidad);
  });
  setLocal('productos', productos);
  renderProductos();

  // 2) Registrar movimiento por cada línea (si existe función global del módulo Inventario, usarla)
  carrito.forEach(item=>{
    const payload = { productoId: item.id, cantidad: item.cantidad, fechaISO, nota: 'Venta TPV #' + folio };
    if(typeof window.registrarMovimientoVentaDesdeTPV === 'function'){
      try{ window.registrarMovimientoVentaDesdeTPV(payload); }
      catch(e){ console.warn('Fallo registrarMovimientoVentaDesdeTPV:', e); }
    } else {
      // fallback: guardamos en localStorage 'movimientos'
      const movs = getLocal('movimientos', []);
      movs.push({
        fecha: fechaISO,
        tipo: 'venta',
        productoId: item.id,
        producto: item.nombre,
        qty: item.cantidad,
        stockResultante: (productos.find(x=>x.id===item.id)?.stock ?? null),
        nota: 'Venta TPV #' + folio
      });
      setLocal('movimientos', movs);
    }
  });

  // 3) Ticket sencillo
  abrirTicket(carrito, folio, fechaISO);

  // 4) Reset carrito
  carrito=[]; renderCarrito();
});

function abrirTicket(items, folio, fechaISO){
  const now = new Date(fechaISO).toLocaleString();
  const total = items.reduce((s,i)=>s+i.precio*i.cantidad,0);
  const rows = items.map(i=>`
    <tr>
      <td>${i.nombre}</td>
      <td class="right">${i.cantidad}</td>
      <td class="right">${money(i.precio)}</td>
      <td class="right">${money(i.precio*i.cantidad)}</td>
    </tr>
  `).join('');

  const html = `<!doctype html><html><head>
  <meta charset="utf-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1"/>
  <title>Ticket ${folio}</title>
  <style>
    body{font-family:ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', monospace; padding:10px}
    h2{margin:0 0 6px 0;font-size:14px}
    table{width:100%;border-collapse:collapse;font-size:12px}
    td,th{border-bottom:1px dashed #888;padding:4px}
    .right{text-align:right}
    .muted{color:#555}
    .tot{font-weight:700}
    @media print{ #p{display:none} body{padding:0} }
  </style>
  </head><body>
  <button id="p" onclick="window.print()">Imprimir</button>
  <h2>DINAMITA GYM</h2>
  <div class="muted">${now} · Folio ${folio}</div>
  <table>
    <thead><tr><th>Producto</th><th class="right">Qty</th><th class="right">Precio</th><th class="right">Subt</th></tr></thead>
    <tbody>${rows}</tbody>
    <tfoot>
      <tr><td colspan="3" class="right tot">Total</td><td class="right tot">${money(total)}</td></tr>
    </tfoot>
  </table>
  <p class="muted">Gracias por su compra</p>
  <script>setTimeout(()=>{ try{window.print()}catch{} }, 400);</script>
  </body></html>`;

  const w = window.open('', '_blank');
  w.document.write(html);
  w.document.close();
  w.focus();
}

// ========= Botón para ver movimientos guardados (debug) ========
$('#btnMovs').addEventListener('click', (e)=>{
  e.preventDefault();
  const movs = getLocal('movimientos', []);
  alert('Movimientos guardados: ' + movs.length);
});
