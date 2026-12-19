const RAW_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
const API_BASE = RAW_BASE;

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
  const { method = 'GET', body, auth = true, headers: extraHeaders = {} } = options;
  const headers = { ...extraHeaders };

  if (body !== undefined && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  if (auth) {
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error('No se pudo conectar con el servidor. Verifica tu conexión.');
  }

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
        ? 'Sesión expirada o no autorizada'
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
    return request('/api/salud', { auth: false });
  },

  async sync() {
    const data = await request('/api/datos');
    applyDatos(data);
    return DB;
  },

  async dashboard() {
    return request('/api/dashboard');
  },

  // ---- Autenticación ----
  async login(username, password) {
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

  async me() {
    const rawUser = await request('/api/auth/me');
    return normalizeUser(rawUser);
  },

  async cambiarPassword(actual, nueva) {
    await request('/api/auth/password', {
      method: 'PUT',
      body: { actual, nueva },
    });
  },

  logout() {
    setToken(null);
    sessionStorage.removeItem('altoke_user');
    clearDB();
  },

  // ---- Roles ----
  async listarRoles() {
    const rows = await request('/api/roles');
    DB.roles = Array.isArray(rows) ? rows : [];
    return DB.roles;
  },

  // ---- CRUD genérico (/api/productos, /api/categorias, /api/proveedores, /api/clientes, /api/usuarios, /api/cajas) ----
  async list(col) {
    const rows = await request(`/api/${col}`);
    if (Array.isArray(rows)) DB[col] = rows;
    return DB[col];
  },

  async save(col, data) {
    const payload = { ...data };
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
      // Actualizar producto puede registrar ajuste en kardex
      await this.listarMovimientos().catch(() => {});
    }
    return saved;
  },

  async toggle(col, id) {
    const updated = await request(`/api/${col}/${id}/activo`, { method: 'PATCH' });
    await this.list(col);
    return updated;
  },

  // ---- Productos por código ----
  async productoPorCodigo(codigo) {
    return request(`/api/productos/codigo/${encodeURIComponent(codigo)}`);
  },

  // ---- Kardex / Inventario ----
  async listarMovimientos(params = {}) {
    const rows = await request(`/api/movimientos-inventario${buildQuery(params)}`);
    if (!params.producto_id && !params.tipo && Array.isArray(rows)) {
      DB.movimientos_inventario = rows;
    }
    return Array.isArray(rows) ? rows : [];
  },

  async ajusteInventario({ producto_id, tipo, cantidad, motivo }) {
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
    const rows = await request('/api/turnos-caja');
    if (Array.isArray(rows)) DB.turnos_caja = rows;
    return DB.turnos_caja;
  },

  async abrirTurno({ caja_id, monto_inicial }) {
    const t = await request('/api/turnos-caja', {
      method: 'POST',
      body: { caja_id, monto_inicial },
    });
    await this.sync();
    return t;
  },

  async cerrarTurno(id, monto_real_cierre, observaciones) {
    const t = await request(`/api/turnos-caja/${id}/cerrar`, {
      method: 'POST',
      body: { monto_real_cierre, observaciones: observaciones || '' },
    });
    await this.sync();
    return t;
  },

  // ---- Ventas ----
  async listarVentas(params = {}) {
    const rows = await request(`/api/ventas${buildQuery(params)}`);
    if (!params.estado && !params.desde && !params.hasta && Array.isArray(rows)) {
      DB.ventas = rows;
    }
    return Array.isArray(rows) ? rows : [];
  },

  async obtenerVenta(id) {
    return request(`/api/ventas/${id}`);
  },

  async crearVenta({ cliente_id, tipo_comprobante, metodo_pago, referencia_pago, monto_recibido, observaciones, items }) {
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
    const v = await request(`/api/ventas/${id}/anular`, {
      method: 'POST',
      body: motivo ? { motivo } : {},
    });
    await this.sync();
    return v;
  },

  // ---- Compras ----
  async listarCompras(params = {}) {
    const rows = await request(`/api/compras${buildQuery(params)}`);
    if (Array.isArray(rows)) DB.compras = rows;
    return DB.compras;
  },

  async obtenerCompra(id) {
    return request(`/api/compras/${id}`);
  },

  async crearCompra({ proveedor_id, tipo_comprobante, serie, numero_comprobante, observaciones, items, recibida }) {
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
    const c = await request(`/api/compras/${id}/recibir`, { method: 'POST' });
    await this.sync();
    return c;
  },

  async anularCompra(id) {
    const c = await request(`/api/compras/${id}/anular`, { method: 'POST' });
    await this.sync();
    return c;
  },
};
