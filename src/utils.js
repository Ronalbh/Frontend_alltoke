import { DB } from './api/api';

export const money = (n) =>
  'S/ ' + Number(n || 0).toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const fdate = (d) =>
  d
    ? new Date(d).toLocaleString('es-PE', {
        day: '2-digit',
        month: '2-digit',
        year: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '—';

export const byId = (col, id) => {
  if (id == null) return undefined;
  return (DB[col] || []).find((x) => x.id === id);
};

export const ESTADO_KIND = {
  COMPLETADA: 'ok',
  RECIBIDA: 'ok',
  ABIERTO: 'info',
  CERRADO: '',
  PENDIENTE: 'warn',
  ANULADA: 'bad',
};

/* Permisos por rol: qué rutas ve cada uno */
export const ACCESS = {
  ADMIN: ['dashboard', 'pos', 'ventas', 'turnos', 'productos', 'categorias', 'inventario', 'compras', 'proveedores', 'clientes', 'usuarios'],
  SUPERVISOR: ['dashboard', 'pos', 'ventas', 'turnos', 'productos', 'categorias', 'inventario', 'compras', 'proveedores', 'clientes'],
  CAJERO: ['dashboard', 'pos', 'ventas', 'turnos', 'clientes'],
  ALMACENERO: ['dashboard', 'productos', 'categorias', 'inventario', 'compras', 'proveedores'],
};

/* Convierte un FormData según la definición de campos */
export function readForm(fd, fields) {
  const o = {};
  fields.forEach((f) => {
    let v = fd.get(f.k);
    if (f.type === 'checkbox') v = fd.has(f.k);
    else if (f.type === 'number' || f.num) v = v === '' || v == null ? null : Number(v);
    else v = v === '' ? null : v;
    o[f.k] = v;
  });
  return o;
}
