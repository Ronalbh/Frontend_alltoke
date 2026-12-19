import { useEffect } from 'react';
import Crud from '../components/Crud';
import { Badge } from '../components/ui';
import { API, DB } from '../api/api';
import { useRefresh } from '../hooks';
import { byId, money } from '../utils';

const catOptions = () => DB.categorias.map((c) => ({ v: c.id, t: c.nombre }));
const rolOptions = () => DB.roles.map((r) => ({ v: r.id, t: r.nombre }));
const UNIDADES = ['UNIDAD', 'BOTELLA', 'LATA', 'PAQUETE', 'CAJA', 'BOLSA', 'KG', 'LITRO'].map((u) => ({ v: u, t: u }));

export function Productos({ canEdit }) {
  const [, refresh] = useRefresh();
  useEffect(() => {
    API.list('categorias').then(() => refresh()).catch(() => {});
  }, []);

  return (
    <Crud
      title="Productos" sub="Catálogo maestro con control de stock y código de barras" col="productos" canEdit={canEdit}
      createLabel="+ Nuevo producto"
      searchKeys={['nombre', 'codigo_barras', 'sku', 'marca']}
      filters={{ label: 'Todas las categorías', options: catOptions, test: (r, f) => String(r.categoria_id) === f }}
      columns={[
        { label: 'Código', render: (r) => <><b>{r.sku}</b><div className="muted">{r.codigo_barras}</div></> },
        { label: 'Producto', render: (r) => <>{r.nombre}<div className="muted">{r.marca}</div></> },
        { label: 'Categoría', render: (r) => byId('categorias', r.categoria_id)?.nombre },
        { label: 'Costo', cls: 'r', render: (r) => money(r.precio_compra) },
        { label: 'Precio', cls: 'r', render: (r) => <b>{money(r.precio_venta)}</b> },
        { label: 'Stock', cls: 'r', render: (r) => <Badge kind={r.stock_actual <= r.stock_minimo ? 'bad' : 'ok'}>{r.stock_actual} / mín {r.stock_minimo}</Badge> },
      ]}
      fields={[
        { k: 'nombre', label: 'Nombre', required: true, full: true },
        { k: 'categoria_id', label: 'Categoría', type: 'select', required: true, num: true, options: catOptions },
        { k: 'marca', label: 'Marca' },
        { k: 'codigo_barras', label: 'Código de barras', required: true, pattern: '.{4,50}' },
        { k: 'sku', label: 'SKU' },
        { k: 'unidad_medida', label: 'Unidad de medida', type: 'select', required: true, options: UNIDADES, default: 'UNIDAD' },
        { k: 'precio_compra', label: 'Precio compra', type: 'number', step: '0.01', min: 0, required: true, default: 0 },
        { k: 'precio_venta', label: 'Precio venta (incl. IGV)', type: 'number', step: '0.01', min: 0.01, required: true },
        { k: 'stock_actual', label: 'Stock actual', type: 'number', min: 0, required: true, default: 0 },
        { k: 'stock_minimo', label: 'Stock mínimo', type: 'number', min: 0, required: true, default: 5 },
        { k: 'descripcion', label: 'Descripción', type: 'textarea', full: true },
        { k: 'afecto_igv', label: 'Afecto a IGV (18%)', type: 'checkbox' },
        { k: 'activo', label: 'Activo', type: 'checkbox' },
      ]}
    />
  );
}

export const Categorias = ({ canEdit }) => (
  <Crud
    title="Categorías" sub="Clasificación de productos" col="categorias" canEdit={canEdit} createLabel="+ Nueva categoría"
    searchKeys={['nombre', 'descripcion']}
    columns={[
      { label: 'Nombre', render: (r) => <b>{r.nombre}</b> },
      { label: 'Descripción', k: 'descripcion' },
      { label: 'Productos', cls: 'r', render: (r) => DB.productos.filter((p) => p.categoria_id === r.id).length },
    ]}
    fields={[
      { k: 'nombre', label: 'Nombre', required: true, full: true },
      { k: 'descripcion', label: 'Descripción', type: 'textarea', full: true },
      { k: 'activo', label: 'Activa', type: 'checkbox' },
    ]}
  />
);

export const Proveedores = ({ canEdit }) => (
  <Crud
    title="Proveedores" sub="Distribuidores que abastecen la tienda" col="proveedores" canEdit={canEdit} createLabel="+ Nuevo proveedor"
    searchKeys={['ruc', 'razon_social', 'nombre_comercial', 'contacto_nombre']}
    validate={(d) => { if (!/^\d{11}$/.test(d.ruc || '')) throw new Error('El RUC debe tener 11 dígitos'); }}
    columns={[
      { label: 'RUC', k: 'ruc' },
      { label: 'Razón social', render: (r) => <b>{r.razon_social}<div className="muted">{r.nombre_comercial}</div></b> },
      { label: 'Contacto', render: (r) => <>{r.contacto_nombre}<div className="muted">{r.telefono}</div></> },
      { label: 'Email', k: 'email' },
    ]}
    fields={[
      { k: 'ruc', label: 'RUC (11 dígitos)', required: true, pattern: '\\d{11}' },
      { k: 'razon_social', label: 'Razón social', required: true },
      { k: 'nombre_comercial', label: 'Nombre comercial' },
      { k: 'contacto_nombre', label: 'Contacto' },
      { k: 'telefono', label: 'Teléfono' },
      { k: 'email', label: 'Email', type: 'email' },
      { k: 'direccion', label: 'Dirección', type: 'textarea', full: true },
      { k: 'activo', label: 'Activo', type: 'checkbox' },
    ]}
  />
);

export const Clientes = ({ canEdit }) => (
  <Crud
    title="Clientes" sub="Ocasionales y registrados (fidelidad / RUC)" col="clientes" canEdit={canEdit} createLabel="+ Nuevo cliente"
    searchKeys={['nombre_completo', 'numero_documento', 'email']}
    filters={{ label: 'Todos los tipos', options: () => [{ v: 'OCASIONAL', t: 'Ocasional' }, { v: 'REGISTRADO', t: 'Registrado' }], test: (r, f) => r.tipo_cliente === f }}
    validate={(d) => {
      if (d.tipo_documento === 'SIN_DOC') d.numero_documento = null;
      else if (!d.numero_documento || d.numero_documento.length < 6) throw new Error('Ingresa un número de documento válido (mín. 6 caracteres)');
    }}
    columns={[
      { label: 'Cliente', render: (r) => <><b>{r.nombre_completo}</b><div className="muted">{r.email}</div></> },
      { label: 'Tipo', render: (r) => <Badge kind={r.tipo_cliente === 'REGISTRADO' ? 'info' : ''}>{r.tipo_cliente}</Badge> },
      { label: 'Documento', render: (r) => (r.numero_documento ? `${r.tipo_documento} ${r.numero_documento}` : '—') },
      { label: 'Teléfono', k: 'telefono' },
      { label: 'Puntos', cls: 'r', k: 'puntos_fidelidad' },
    ]}
    fields={[
      { k: 'nombre_completo', label: 'Nombre completo', required: true, full: true },
      { k: 'tipo_cliente', label: 'Tipo de cliente', type: 'select', required: true, default: 'REGISTRADO', options: [{ v: 'OCASIONAL', t: 'Ocasional' }, { v: 'REGISTRADO', t: 'Registrado' }] },
      { k: 'tipo_documento', label: 'Tipo de documento', type: 'select', required: true, default: 'DNI', options: ['SIN_DOC', 'DNI', 'RUC', 'CE', 'PASAPORTE'].map((v) => ({ v, t: v })) },
      { k: 'numero_documento', label: 'N° de documento' },
      { k: 'telefono', label: 'Teléfono' },
      { k: 'email', label: 'Email', type: 'email' },
      { k: 'puntos_fidelidad', label: 'Puntos de fidelidad', type: 'number', min: 0, default: 0 },
      { k: 'direccion', label: 'Dirección', type: 'textarea', full: true },
      { k: 'activo', label: 'Activo', type: 'checkbox' },
    ]}
  />
);

export function Usuarios() {
  const [, refresh] = useRefresh();
  useEffect(() => {
    API.listarRoles().then(() => refresh()).catch(() => {});
  }, []);

  return (
    <Crud
      title="Usuarios" sub="Acceso al sistema por rol" col="usuarios" createLabel="+ Nuevo usuario"
      searchKeys={['username', 'nombre_completo', 'email', 'dni']}
      validate={(d, editing) => {
        if (!editing?.id && (!d.password || d.password.length < 8)) {
          throw new Error('La contraseña debe tener al menos 8 caracteres');
        }
        if (editing?.id && d.password && d.password.length < 8) {
          throw new Error('La nueva contraseña debe tener al menos 8 caracteres');
        }
      }}
      columns={[
        { label: 'Usuario', render: (r) => <><b>{r.nombre_completo}</b><div className="muted">@{r.username}</div></> },
        { label: 'Rol', render: (r) => <Badge kind="info">{byId('roles', r.rol_id)?.nombre || `Rol #${r.rol_id}`}</Badge> },
        { label: 'Email', k: 'email' },
        { label: 'DNI', k: 'dni' },
      ]}
      fields={[
        { k: 'nombre_completo', label: 'Nombre completo', required: true, full: true },
        { k: 'username', label: 'Usuario', required: true, pattern: '\\S{3,50}' },
        { k: 'rol_id', label: 'Rol', type: 'select', required: true, num: true, options: rolOptions },
        { k: 'email', label: 'Email', type: 'email', required: true },
        {
          k: 'password',
          label: 'Contraseña',
          type: 'password',
          minLength: 8,
          maxLength: 72,
          required: (v) => !v?.id,
          ph: (v) => (v?.id ? 'Dejar vacío para mantener la actual' : 'Mínimo 8 caracteres'),
        },
        { k: 'dni', label: 'DNI', pattern: '\\d{8,15}' },
        { k: 'telefono', label: 'Teléfono' },
        { k: 'activo', label: 'Activo', type: 'checkbox' },
      ]}
    />
  );
}
