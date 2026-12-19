import { MOCK_DB } from './mockData';

const isLocalhost =
  typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

const RAW_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
const API_BASE = isLocalhost ? '' : RAW_BASE;

export const DB = {
  roles: [],
  usuarios: [],
  categorias: [],
  productos: [],
  proveedores: [],
  compras: [],
  clientes: [],
  cajas: [],
  turnos_caja: [],
  ventas: [],
  movimientos_inventario: [],
};

export const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
export const IGV = 0.18;

export const isDemoMode = () => sessionStorage.getItem('altoke_demo') === '1';

function getToken() {
  return localStorage.getItem('token');
}

function setToken(token) {
  if (token) localStorage.setItem('token', token);
  else localStorage.removeItem('token');
}

function clearDB() {
  Object.keys(DB).forEach((k) => {
    DB[k] = [];
  });
}

function loadDemoDB() {
  const stored = JSON.parse(localStorage.getItem('altoke_db') || 'null') || structuredClone(MOCK_DB);
  applyDatos(stored);
  return DB;
}

function persistDemoDB() {
  localStorage.setItem('altoke_db', JSON.stringify(DB));
}

const nextId = (col) => Math.max(0, ...(DB[col] || []).map((x) => x.id)) + 1;

function demoMov(producto_id, usuario_id, tipo, cantidad, motivo) {
  const p = DB.productos.find((x) => x.id === producto_id);
  if (!p) throw new Error('Producto no encontrado');
  const entra = ['ENTRADA_COMPRA', 'AJUSTE_POSITIVO', 'DEVOLUCION_CLIENTE'].includes(tipo);
  const nuevo = p.stock_actual + (entra ? cantidad : -cantidad);
  if (nuevo < 0) throw new Error(`Stock insuficiente para "${p.nombre}" (disponible ${p.stock_actual})`);
  DB.movimientos_inventario.push({
    id: nextId('movimientos_inventario'),
    producto_id,
    usuario_id,
    tipo_movimiento: tipo,
    cantidad,
    stock_anterior: p.stock_actual,
    stock_nuevo: nuevo,
    motivo,
    fecha_movimiento: new Date().toISOString(),
  });
  p.stock_actual = nuevo;
}

function getDemoUser() {
  try {
    return JSON.parse(sessionStorage.getItem('altoke_user') || 'null');
  } catch {
    return null;
  }
}

export function normalizeUser(u, roles = DB.roles) {
  if (!u) return null;
  const rolObj = typeof u.rol === 'object' && u.rol !== null ? u.rol : null;
  const rolId = u.rol_id ?? u.rolId ?? rolObj?.id ?? null;
  const matchedRole = roles.find((r) => r.id === rolId);
  const rolCode = (
    (typeof u.rol === 'string' ? u.rol : null) ??
    u.rol_codigo ??
    rolObj?.codigo ??
    matchedRole?.codigo ??
    ''
  ).toUpperCase();

  return {
    ...u,
    rol_id: rolId,
    rol: rolCode,
  };
}

function applyDatos(data) {
  if (!data || typeof data !== 'object') return;
  DB.roles = Array.isArray(data.roles) ? data.roles : [];
  DB.usuarios = Array.isArray(data.usuarios) ? data.usuarios : [];
  DB.categorias = Array.isArray(data.categorias) ? data.categorias : [];
  DB.productos = Array.isArray(data.productos) ? data.productos : [];
  DB.proveedores = Array.isArray(data.proveedores) ? data.proveedores : [];
  DB.compras = Array.isArray(data.compras) ? data.compras : [];
  DB.clientes = Array.isArray(data.clientes) ? data.clientes : [];
  DB.cajas = Array.isArray(data.cajas) ? data.cajas : [];
  DB.turnos_caja = Array.isArray(data.turnos_caja ?? data.turnosCaja ?? data.turnos)
    ? (data.turnos_caja ?? data.turnosCaja ?? data.turnos)
    : [];
  DB.ventas = Array.isArray(data.ventas) ? data.ventas : [];
  DB.movimientos_inventario = Array.isArray(
    data.movimientos_inventario ?? data.movimientosInventario ?? data.movimientos
  )
    ? (data.movimientos_inventario ?? data.movimientosInventario ?? data.movimientos)
    : [];
}

function extractErrorMessage(payload, fallback) {
  if (!payload) return fallback;
  if (typeof payload === 'string') return payload;
  if (payload.mensaje) return payload.mensaje;
  if (payload.message) return payload.message;
  if (payload.error && typeof payload.error === 'string') return payload.error;
  if (payload.detail) return payload.detail;
  if (payload.errors && typeof payload.errors === 'object') {
    const first = Object.values(payload.errors)[0];
    if (typeof first === 'string') return first;
  }
  return fallback;
}

async function request(path, options = {}) {
  const { method = 'GET', body, auth = true, timeoutMs = 35000, headers: extraHeaders = {} } = options;
  const headers = { ...extraHeaders };

  if (body !== undefined && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  if (auth) {
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);

  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: ctrl.signal,
    });
  } catch (err) {
    clearTimeout(timer);
    if (err?.name === 'AbortError') {
      throw new Error('El servidor tardó demasiado en responder. Intenta nuevamente.');
    }
    throw new Error('No se pudo conectar con el servidor. Verifica tu conexión.');
  }
  clearTimeout(timer);

  const text = await res.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!res.ok) {
    if (res.status === 401 && auth) {
      setToken(null);
      sessionStorage.removeItem('altoke_user');
      clearDB();
      window.dispatchEvent(new Event('altoke:unauthorized'));
    }
    const msg = extractErrorMessage(
      data,
      res.status === 401
        ? 'Usuario o contraseña incorrectos, o sesión expirada'
        : `Error ${res.status} al comunicarse con el servidor`
    );
    const err = new Error(msg);
    err.status = res.status;
    err.data = data;
    throw err;
  }

  return data;
}

function buildQuery(params = {}) {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') qs.set(k, String(v));
  });
  const str = qs.toString();
  return str ? `?${str}` : '';
}

export const API = {
  // ---- Salud y sistema ----
  async salud() {
    return request('/api/salud', { auth: false, timeoutMs: 12000 });
  },

  async sync() {
    if (isDemoMode()) return loadDemoDB();
    const data = await request('/api/datos');
    applyDatos(data);
    return DB;
  },

  async dashboard() {
    if (isDemoMode()) return null;
    return request('/api/dashboard');
  },

  resetDemo() {
    localStorage.removeItem('altoke_db');
    loadDemoDB();
  },

  // ---- Autenticación ----
  async login(username, password) {
    sessionStorage.removeItem('altoke_demo');
    const data = await request('/api/auth/login', {
      method: 'POST',
      auth: false,
      body: { username, password },
    });
    const token = data?.token || data?.accessToken || data?.jwt;
    if (!token) throw new Error('El servidor no devolvió un token válido');
    setToken(token);

    let rawUser = data?.usuario || data?.user || null;
    if (!rawUser) {
      rawUser = await request('/api/auth/me');
    }
    await this.sync();
    const usuario = normalizeUser(rawUser);
    return { token, usuario };
  },

  loginDemo(username = 'admin.altoke') {
    setToken(null);
    sessionStorage.setItem('altoke_demo', '1');
    loadDemoDB();
    const clean = (username || '').trim() || 'admin.altoke';
    const existing = DB.usuarios.find((u) => u.username.toLowerCase() === clean.toLowerCase());
    const usuario = existing
      ? normalizeUser(existing)
      : {
          id: 1,
          rol_id: 1,
          rol: 'ADMIN',
          username: clean,
          email: `${clean}@altoke.pe`,
          nombre_completo: clean,
          activo: true,
        };
    return { usuario };
  },

  async me() {
    if (isDemoMode()) return getDemoUser();
    const rawUser = await request('/api/auth/me');
    return normalizeUser(rawUser);
  },

  async cambiarPassword(actual, nueva) {
    if (isDemoMode()) return;
    await request('/api/auth/password', {
      method: 'PUT',
      body: { actual, nueva },
    });
  },

  logout() {
    setToken(null);
    sessionStorage.removeItem('altoke_user');
    sessionStorage.removeItem('altoke_demo');
    clearDB();
  },

  // ---- Roles ----
  async listarRoles() {
    if (isDemoMode()) return DB.roles;
    const rows = await request('/api/roles');
    DB.roles = Array.isArray(rows) ? rows : [];
    return DB.roles;
  },

  // ---- CRUD genérico (/api/productos, /api/categorias, /api/proveedores, /api/clientes, /api/usuarios, /api/cajas) ----
  async list(col) {
    if (isDemoMode()) return DB[col] || [];
    const rows = await request(`/api/${col}`);
    if (Array.isArray(rows)) DB[col] = rows;
    return DB[col];
  },

  async save(col, data) {
    const payload = { ...data };
    if (isDemoMode()) {
      if (payload.id) {
        const target = DB[col].find((x) => x.id === payload.id);
        if (target) Object.assign(target, payload);
      } else {
        payload.id = nextId(col);
        payload.activo ??= true;
        payload.created_at = new Date().toISOString();
        DB[col].push(payload);
      }
      persistDemoDB();
      return payload;
    }

    const id = payload.id;
    delete payload.id;
    if (col === 'usuarios' && !payload.password) {
      delete payload.password;
    }

    const saved = id
      ? await request(`/api/${col}/${id}`, { method: 'PUT', body: payload })
      : await request(`/api/${col}`, { method: 'POST', body: payload });

    await this.list(col);
    if (col === 'productos' && id) {
      await this.listarMovimientos().catch(() => {});
    }
    return saved;
  },

  async toggle(col, id) {
    if (isDemoMode()) {
      const x = DB[col].find((i) => i.id === id);
      if (x) x.activo = !x.activo;
      persistDemoDB();
      return x;
    }
    const updated = await request(`/api/${col}/${id}/activo`, { method: 'PATCH' });
    await this.list(col);
    return updated;
  },

  // ---- Productos por código ----
  async productoPorCodigo(codigo) {
    if (isDemoMode()) {
      const p = DB.productos.find((x) => x.activo && x.codigo_barras === codigo);
      if (!p) throw new Error('Código no encontrado');
      return p;
    }
    return request(`/api/productos/codigo/${encodeURIComponent(codigo)}`);
  },

  // ---- Kardex / Inventario ----
  async listarMovimientos(params = {}) {
    if (isDemoMode()) {
      return DB.movimientos_inventario.filter(
        (m) =>
          (!params.producto_id || m.producto_id === Number(params.producto_id)) &&
          (!params.tipo || m.tipo_movimiento === params.tipo)
      );
    }
    const rows = await request(`/api/movimientos-inventario${buildQuery(params)}`);
    if (!params.producto_id && !params.tipo && Array.isArray(rows)) {
      DB.movimientos_inventario = rows;
    }
    return Array.isArray(rows) ? rows : [];
  },

  async ajusteInventario({ producto_id, tipo, cantidad, motivo }) {
    if (isDemoMode()) {
      const uid = getDemoUser()?.id || 1;
      demoMov(producto_id, uid, tipo, cantidad, motivo);
      persistDemoDB();
      return;
    }
    const mov = await request('/api/movimientos-inventario', {
      method: 'POST',
      body: { producto_id, tipo, cantidad, motivo },
    });
    await this.sync();
    return mov;
  },

  // ---- Turnos de caja ----
  turnoAbierto(usuario_id) {
    return DB.turnos_caja.find((t) => (!usuario_id || t.usuario_id === usuario_id) && t.estado === 'ABIERTO') || null;
  },

  async turnoAbiertoActual() {
    if (isDemoMode()) return this.turnoAbierto(getDemoUser()?.id);
    try {
      const t = await request('/api/turnos-caja/abierto');
      if (t && t.id) {
        const idx = DB.turnos_caja.findIndex((x) => x.id === t.id);
        if (idx >= 0) DB.turnos_caja[idx] = t;
        else DB.turnos_caja.unshift(t);
        return t;
      }
      return null;
    } catch (err) {
      if (err.status === 404 || err.status === 204) return null;
      throw err;
    }
  },

  async listarTurnos() {
    if (isDemoMode()) return DB.turnos_caja;
    const rows = await request('/api/turnos-caja');
    if (Array.isArray(rows)) DB.turnos_caja = rows;
    return DB.turnos_caja;
  },

  async abrirTurno({ caja_id, monto_inicial }) {
    if (isDemoMode()) {
      const usuario_id = getDemoUser()?.id || 1;
      if (this.turnoAbierto(usuario_id)) throw new Error('Ya tienes un turno abierto');
      if (DB.turnos_caja.some((t) => t.caja_id === caja_id && t.estado === 'ABIERTO')) {
        throw new Error('Esa caja ya tiene un turno abierto');
      }
      const id = nextId('turnos_caja');
      const t = {
        id,
        codigo_turno: `TURNO-${String(id).padStart(4, '0')}-${Date.now().toString(36).toUpperCase()}`,
        caja_id,
        usuario_id,
        fecha_apertura: new Date().toISOString(),
        fecha_cierre: null,
        monto_inicial,
        total_ventas_efectivo: 0,
        total_ventas_digital: 0,
        monto_esperado_cierre: null,
        monto_real_cierre: null,
        diferencia: null,
        estado: 'ABIERTO',
        observaciones: '',
      };
      DB.turnos_caja.push(t);
      persistDemoDB();
      return t;
    }
    const t = await request('/api/turnos-caja', {
      method: 'POST',
      body: { caja_id, monto_inicial },
    });
    await this.sync();
    return t;
  },

  async cerrarTurno(id, monto_real_cierre, observaciones) {
    if (isDemoMode()) {
      const t = DB.turnos_caja.find((x) => x.id === id);
      if (!t) throw new Error('Turno no encontrado');
      t.monto_esperado_cierre = round2(t.monto_inicial + t.total_ventas_efectivo);
      t.monto_real_cierre = monto_real_cierre;
      t.diferencia = round2(monto_real_cierre - t.monto_esperado_cierre);
      t.fecha_cierre = new Date().toISOString();
      t.estado = 'CERRADO';
      t.observaciones = observaciones || '';
      persistDemoDB();
      return t;
    }
    const t = await request(`/api/turnos-caja/${id}/cerrar`, {
      method: 'POST',
      body: { monto_real_cierre, observaciones: observaciones || '' },
    });
    await this.sync();
    return t;
  },

  // ---- Ventas ----
  async listarVentas(params = {}) {
    if (isDemoMode()) {
      return DB.ventas.filter((v) => !params.estado || v.estado === params.estado);
    }
    const rows = await request(`/api/ventas${buildQuery(params)}`);
    if (!params.estado && !params.desde && !params.hasta && Array.isArray(rows)) {
      DB.ventas = rows;
    }
    return Array.isArray(rows) ? rows : [];
  },

  async obtenerVenta(id) {
    if (isDemoMode()) return DB.ventas.find((v) => v.id === id) || null;
    return request(`/api/ventas/${id}`);
  },

  async crearVenta({ cliente_id, tipo_comprobante, metodo_pago, referencia_pago, monto_recibido, observaciones, items }) {
    if (isDemoMode()) {
      const usuario_id = getDemoUser()?.id || 1;
      const turno = this.turnoAbierto(usuario_id);
      if (!turno) throw new Error('Debes abrir un turno de caja');
      const fullItems = items.map((i) => {
        const p = DB.productos.find((x) => x.id === i.producto_id);
        return { producto_id: i.producto_id, cantidad: i.cantidad, precio_unitario: Number(p?.precio_venta || 0) };
      });
      const total = round2(fullItems.reduce((s, i) => s + i.cantidad * i.precio_unitario, 0));
      if (monto_recibido < total) throw new Error('El monto recibido es menor al total');
      const serie = { TICKET: 'T001', BOLETA: 'B001', FACTURA: 'F001' }[tipo_comprobante];
      const n = DB.ventas.filter((v) => v.tipo_comprobante === tipo_comprobante).length + 1;
      const subtotal = round2(total / (1 + IGV));
      const id = nextId('ventas');
      fullItems.forEach((i) =>
        demoMov(i.producto_id, usuario_id, 'SALIDA_VENTA', i.cantidad, `Salida por venta ${serie}-${String(n).padStart(8, '0')}`)
      );
      const v = {
        id,
        turno_caja_id: turno.id,
        usuario_id,
        cliente_id,
        tipo_comprobante,
        serie,
        numero_correlativo: String(n).padStart(8, '0'),
        fecha_venta: new Date().toISOString(),
        metodo_pago,
        referencia_pago,
        tasa_igv: IGV,
        subtotal,
        igv: round2(total - subtotal),
        descuento: 0,
        total,
        monto_recibido,
        vuelto: round2(monto_recibido - total),
        estado: 'COMPLETADA',
        observaciones,
        detalle: fullItems,
      };
      DB.ventas.push(v);
      if (metodo_pago === 'EFECTIVO') turno.total_ventas_efectivo = round2(turno.total_ventas_efectivo + total);
      else turno.total_ventas_digital = round2(turno.total_ventas_digital + total);
      persistDemoDB();
      return v;
    }

    const v = await request('/api/ventas', {
      method: 'POST',
      body: {
        cliente_id: cliente_id ?? null,
        tipo_comprobante,
        metodo_pago,
        referencia_pago: referencia_pago || null,
        monto_recibido,
        observaciones: observaciones || null,
        items: items.map(({ producto_id, cantidad }) => ({ producto_id, cantidad })),
      },
    });
    await this.sync();
    return v;
  },

  async anularVenta(id, motivo = '') {
    if (isDemoMode()) {
      const usuario_id = getDemoUser()?.id || 1;
      const v = DB.ventas.find((x) => x.id === id);
      if (!v || v.estado === 'ANULADA') return v;
      (v.detalle || []).forEach((d) =>
        demoMov(d.producto_id, usuario_id, 'DEVOLUCION_CLIENTE', d.cantidad, `Anulación de venta ${v.serie}-${v.numero_correlativo}`)
      );
      v.estado = 'ANULADA';
      v.vuelto = 0;
      persistDemoDB();
      return v;
    }

    const v = await request(`/api/ventas/${id}/anular`, {
      method: 'POST',
      body: motivo ? { motivo } : {},
    });
    await this.sync();
    return v;
  },

  // ---- Compras ----
  async listarCompras(params = {}) {
    if (isDemoMode()) return DB.compras;
    const rows = await request(`/api/compras${buildQuery(params)}`);
    if (Array.isArray(rows)) DB.compras = rows;
    return DB.compras;
  },

  async obtenerCompra(id) {
    if (isDemoMode()) return DB.compras.find((c) => c.id === id) || null;
    return request(`/api/compras/${id}`);
  },

  async crearCompra({ proveedor_id, tipo_comprobante, serie, numero_comprobante, observaciones, items, recibida }) {
    if (isDemoMode()) {
      const usuario_id = getDemoUser()?.id || 1;
      const fullItems = items.map((i) => {
        const p = DB.productos.find((x) => x.id === i.producto_id);
        return { producto_id: i.producto_id, cantidad: i.cantidad, costo_unitario: Number(p?.precio_compra || 0) };
      });
      const subtotal = round2(fullItems.reduce((s, i) => s + i.cantidad * i.costo_unitario, 0));
      const igv = round2(subtotal * IGV);
      const c = {
        id: nextId('compras'),
        proveedor_id,
        usuario_id,
        tipo_comprobante,
        serie,
        numero_comprobante,
        fecha_compra: new Date().toISOString(),
        subtotal,
        igv,
        total: round2(subtotal + igv),
        estado: 'PENDIENTE',
        observaciones,
        detalle: fullItems,
      };
      DB.compras.push(c);
      if (recibida) await this.recibirCompra(c.id);
      persistDemoDB();
      return c;
    }

    const c = await request('/api/compras', {
      method: 'POST',
      body: {
        proveedor_id,
        tipo_comprobante,
        serie,
        numero_comprobante,
        observaciones: observaciones || null,
        items: items.map(({ producto_id, cantidad }) => ({ producto_id, cantidad })),
        recibida: !!recibida,
      },
    });
    await this.sync();
    return c;
  },

  async recibirCompra(id) {
    if (isDemoMode()) {
      const usuario_id = getDemoUser()?.id || 1;
      const c = DB.compras.find((x) => x.id === id);
      if (!c) throw new Error('Compra no encontrada');
      (c.detalle || []).forEach((d) => {
        demoMov(d.producto_id, usuario_id, 'ENTRADA_COMPRA', d.cantidad, `Ingreso por compra ${c.serie}-${c.numero_comprobante}`);
        const p = DB.productos.find((x) => x.id === d.producto_id);
        if (p) p.precio_compra = d.costo_unitario;
      });
      c.estado = 'RECIBIDA';
      persistDemoDB();
      return c;
    }

    const c = await request(`/api/compras/${id}/recibir`, { method: 'POST' });
    await this.sync();
    return c;
  },

  async anularCompra(id) {
    if (isDemoMode()) {
      const c = DB.compras.find((x) => x.id === id);
      if (c) c.estado = 'ANULADA';
      persistDemoDB();
      return c;
    }
    const c = await request(`/api/compras/${id}/anular`, { method: 'POST' });
    await this.sync();
    return c;
  },
};
