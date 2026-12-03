import { MOCK_DB } from './mockData';
/* Capa de API SIMULADA.
   Cada función imita un endpoint REST. Para conectar el backend real, reemplaza
   el cuerpo de `call()` por fetch(`${API_BASE}${path}`, {...}) y mantén las firmas.

   Endpoints previstos:
     POST   /auth/login                 GET/POST /productos      PUT/DELETE /productos/:id
     GET    /categorias | /proveedores | /clientes | /cajas | /usuarios | /roles  (CRUD igual)
     GET    /ventas  POST /ventas       POST /ventas/:id/anular
     GET    /compras POST /compras      POST /compras/:id/recibir
     GET    /inventario/movimientos     POST /inventario/ajustes
     GET    /turnos  POST /turnos/abrir POST /turnos/:id/cerrar
*/
const API_BASE = ''; // p.ej. 'https://altoke-api.onrender.com/api'
export const DB = JSON.parse(localStorage.getItem('altoke_db') || 'null') || structuredClone(MOCK_DB);
const persist = () => localStorage.setItem('altoke_db', JSON.stringify(DB));
const wait = (ms = 200) => new Promise((r) => setTimeout(r, ms));
const nextId = (col) => Math.max(0, ...DB[col].map((x) => x.id)) + 1;
export const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
export const IGV = 0.18;

export const API = {
  reset() { localStorage.removeItem('altoke_db'); location.reload(); },

  async login(username, password) {
    await wait();
    const u = DB.usuarios.find((x) => x.username === username && x.activo);
    if (!u || !password) throw new Error('Usuario o contraseña incorrectos');
    u.ultimo_acceso_at = new Date().toISOString(); persist();
    return { token: 'mock-jwt', usuario: { ...u, rol: DB.roles.find((r) => r.id === u.rol_id).codigo } };
  },

  // ---- CRUD genérico ----
  async list(col) { await wait(120); return DB[col]; },
  async save(col, data) {
    await wait();
    if (data.id) { Object.assign(DB[col].find((x) => x.id === data.id), data); }
    else { data.id = nextId(col); data.activo ??= true; data.created_at = new Date().toISOString(); DB[col].push(data); }
    persist(); return data;
  },
  async toggle(col, id) { await wait(100); const x = DB[col].find((i) => i.id === id); x.activo = !x.activo; persist(); return x; },

  // ---- Kardex ----
  _mov(producto_id, usuario_id, tipo, cantidad, motivo) {
    const p = DB.productos.find((x) => x.id === producto_id);
    const entra = ['ENTRADA_COMPRA', 'AJUSTE_POSITIVO', 'DEVOLUCION_CLIENTE'].includes(tipo);
    const nuevo = p.stock_actual + (entra ? cantidad : -cantidad);
    if (nuevo < 0) throw new Error(`Stock insuficiente para "${p.nombre}" (disponible ${p.stock_actual})`);
    DB.movimientos_inventario.push({ id: nextId('movimientos_inventario'), producto_id, usuario_id, tipo_movimiento: tipo, cantidad, stock_anterior: p.stock_actual, stock_nuevo: nuevo, motivo, fecha_movimiento: new Date().toISOString() });
    p.stock_actual = nuevo;
  },
  async ajusteInventario({ producto_id, tipo, cantidad, motivo, usuario_id }) {
    await wait(); this._mov(producto_id, usuario_id, tipo, cantidad, motivo); persist();
  },

  // ---- Turnos de caja ----
  turnoAbierto(usuario_id) { return DB.turnos_caja.find((t) => t.usuario_id === usuario_id && t.estado === 'ABIERTO'); },
  async abrirTurno({ caja_id, usuario_id, monto_inicial }) {
    await wait();
    if (this.turnoAbierto(usuario_id)) throw new Error('Ya tienes un turno abierto');
    if (DB.turnos_caja.some((t) => t.caja_id === caja_id && t.estado === 'ABIERTO')) throw new Error('Esa caja ya tiene un turno abierto');
    const id = nextId('turnos_caja');
    const t = { id, codigo_turno: `TURNO-${String(id).padStart(4, '0')}-${Date.now().toString(36).toUpperCase()}`, caja_id, usuario_id, fecha_apertura: new Date().toISOString(), fecha_cierre: null, monto_inicial, total_ventas_efectivo: 0, total_ventas_digital: 0, monto_esperado_cierre: null, monto_real_cierre: null, diferencia: null, estado: 'ABIERTO', observaciones: '' };
    DB.turnos_caja.push(t); persist(); return t;
  },
  async cerrarTurno(id, monto_real, observaciones) {
    await wait();
    const t = DB.turnos_caja.find((x) => x.id === id);
    t.monto_esperado_cierre = round2(t.monto_inicial + t.total_ventas_efectivo);
    t.monto_real_cierre = monto_real; t.diferencia = round2(monto_real - t.monto_esperado_cierre);
    t.fecha_cierre = new Date().toISOString(); t.estado = 'CERRADO'; t.observaciones = observaciones || ''; persist(); return t;
  },

  // ---- Ventas ----
  async crearVenta({ usuario_id, cliente_id, tipo_comprobante, metodo_pago, referencia_pago, monto_recibido, items }) {
    await wait(300);
    const turno = this.turnoAbierto(usuario_id);
    if (!turno) throw new Error('Debes abrir un turno de caja');
    const total = round2(items.reduce((s, i) => s + i.cantidad * i.precio_unitario, 0));
    if (monto_recibido < total) throw new Error('El monto recibido es menor al total');
    const serie = { TICKET: 'T001', BOLETA: 'B001', FACTURA: 'F001' }[tipo_comprobante];
    const n = DB.ventas.filter((v) => v.tipo_comprobante === tipo_comprobante).length + 1;
    const subtotal = round2(total / (1 + IGV));
    const id = nextId('ventas');
    items.forEach((i) => this._mov(i.producto_id, usuario_id, 'SALIDA_VENTA', i.cantidad, `Salida por venta ${serie}-${String(n).padStart(8, '0')}`));
    const v = { id, turno_caja_id: turno.id, usuario_id, cliente_id, tipo_comprobante, serie, numero_correlativo: String(n).padStart(8, '0'), fecha_venta: new Date().toISOString(), metodo_pago, referencia_pago, tasa_igv: IGV, subtotal, igv: round2(total - subtotal), descuento: 0, total, monto_recibido, vuelto: round2(monto_recibido - total), estado: 'COMPLETADA', detalle: items.map(({ producto_id, cantidad, precio_unitario }) => ({ producto_id, cantidad, precio_unitario })) };
    DB.ventas.push(v);
    if (metodo_pago === 'EFECTIVO') turno.total_ventas_efectivo = round2(turno.total_ventas_efectivo + total); else turno.total_ventas_digital = round2(turno.total_ventas_digital + total);
    persist(); return v;
  },
  async anularVenta(id, usuario_id) {
    await wait();
    const v = DB.ventas.find((x) => x.id === id);
    if (v.estado === 'ANULADA') return v;
    v.detalle.forEach((d) => this._mov(d.producto_id, usuario_id, 'DEVOLUCION_CLIENTE', d.cantidad, `Anulación de venta ${v.serie}-${v.numero_correlativo}`));
    v.estado = 'ANULADA'; v.vuelto = 0; persist(); return v;
  },

  // ---- Compras ----
  async crearCompra({ proveedor_id, usuario_id, tipo_comprobante, serie, numero_comprobante, observaciones, items, recibida }) {
    await wait();
    const subtotal = round2(items.reduce((s, i) => s + i.cantidad * i.costo_unitario, 0));
    const igv = round2(subtotal * IGV);
    const c = { id: nextId('compras'), proveedor_id, usuario_id, tipo_comprobante, serie, numero_comprobante, fecha_compra: new Date().toISOString(), subtotal, igv, total: round2(subtotal + igv), estado: 'PENDIENTE', observaciones, detalle: items };
    DB.compras.push(c); if (recibida) await this.recibirCompra(c.id, usuario_id); persist(); return c;
  },
  async recibirCompra(id, usuario_id) {
    await wait(100);
    const c = DB.compras.find((x) => x.id === id);
    c.detalle.forEach((d) => { this._mov(d.producto_id, usuario_id, 'ENTRADA_COMPRA', d.cantidad, `Ingreso por compra ${c.serie}-${c.numero_comprobante}`); DB.productos.find((p) => p.id === d.producto_id).precio_compra = d.costo_unitario; });
    c.estado = 'RECIBIDA'; persist(); return c;
  },
  async anularCompra(id) { await wait(100); DB.compras.find((x) => x.id === id).estado = 'ANULADA'; persist(); },
};
