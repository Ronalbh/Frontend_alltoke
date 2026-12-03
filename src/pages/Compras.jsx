import { useState } from 'react';
import { API, DB, IGV, round2 } from '../api/api';
import { useAuth } from '../auth';
import { EstadoBadge, Modal, PageHead, Table, useToast } from '../components/ui';
import { useRefresh } from '../hooks';
import { byId, fdate, money } from '../utils';

export default function Compras() {
  const { user } = useAuth();
  const toast = useToast();
  const [, refresh] = useRefresh();
  const [nueva, setNueva] = useState(false);
  const [detalle, setDetalle] = useState(null);
  const rows = [...DB.compras].sort((a, b) => new Date(b.fecha_compra) - new Date(a.fecha_compra));

  return (
    <>
      <PageHead title="Compras" sub="Órdenes y comprobantes de mercadería a proveedores">
        <button className="btn p" onClick={() => setNueva(true)}>+ Nueva compra</button>
      </PageHead>
      <div className="card">
        <Table rows={rows} cols={[
          { label: 'Comprobante', render: (c) => `${c.tipo_comprobante} ${c.serie}-${c.numero_comprobante}` },
          { label: 'Proveedor', render: (c) => byId('proveedores', c.proveedor_id)?.razon_social },
          { label: 'Fecha', render: (c) => fdate(c.fecha_compra) },
          { label: 'Subtotal', cls: 'r', render: (c) => money(c.subtotal) },
          { label: 'IGV', cls: 'r', render: (c) => money(c.igv) },
          { label: 'Total', cls: 'r', render: (c) => <b>{money(c.total)}</b> },
          { label: 'Estado', render: (c) => <EstadoBadge estado={c.estado} /> },
          { label: '', cls: 'r', render: (c) => (
            <>
              <button className="btn sm" onClick={() => setDetalle(c)}>Ver</button>{' '}
              {c.estado === 'PENDIENTE' && <>
                <button className="btn sm p" onClick={async () => { await API.recibirCompra(c.id, user.id); toast('Mercadería recibida, stock actualizado'); refresh(); }}>Recibir</button>{' '}
                <button className="btn sm d" onClick={async () => { await API.anularCompra(c.id); refresh(); }}>Anular</button>
              </>}
            </>
          ) },
        ]} />
      </div>
      {nueva && <NuevaCompra onClose={() => setNueva(false)} onDone={() => { toast('Compra registrada'); refresh(); }} userId={user.id} />}
      {detalle && (
        <Modal title={`Compra ${detalle.serie}-${detalle.numero_comprobante}`} onClose={() => setDetalle(null)}>
          <p className="muted">{detalle.observaciones}</p>
          <Table rows={detalle.detalle.map((d, i) => ({ ...d, id: i }))} cols={[
            { label: 'Producto', render: (d) => byId('productos', d.producto_id)?.nombre },
            { label: 'Cant.', cls: 'r', k: 'cantidad' },
            { label: 'Costo unit.', cls: 'r', render: (d) => money(d.costo_unitario) },
            { label: 'Total línea', cls: 'r', render: (d) => money(d.cantidad * d.costo_unitario * (1 + IGV)) },
          ]} />
        </Modal>
      )}
    </>
  );
}

function NuevaCompra({ onClose, onDone, userId }) {
  const [items, setItems] = useState([{ producto_id: DB.productos[0].id, cantidad: 1, costo_unitario: DB.productos[0].precio_compra }]);
  const upd = (i, patch) => setItems(items.map((it, k) => (k === i ? { ...it, ...patch } : it)));
  const subtotal = round2(items.reduce((s, i) => s + i.cantidad * i.costo_unitario, 0));

  return (
    <Modal wide title="Nueva compra" onClose={onClose} submit="Registrar compra" onSubmit={async (fd) => {
      if (!items.length) throw new Error('Agrega al menos un producto');
      await API.crearCompra({
        proveedor_id: Number(fd.get('prov')), usuario_id: userId, tipo_comprobante: fd.get('tipo'), serie: fd.get('serie'),
        numero_comprobante: fd.get('num'), observaciones: fd.get('obs'), items, recibida: fd.has('recibida'),
      });
      onDone();
    }}>
      <div className="form">
        <div className="full"><label>Proveedor *</label><select name="prov" required>{DB.proveedores.filter((p) => p.activo).map((p) => <option key={p.id} value={p.id}>{p.razon_social}</option>)}</select></div>
        <div><label>Tipo comprobante</label><select name="tipo">{['FACTURA', 'BOLETA', 'GUIA_REMISION', 'NOTA_CREDITO', 'OTRO'].map((t) => <option key={t}>{t}</option>)}</select></div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 8 }}>
          <div><label>Serie *</label><input name="serie" required defaultValue="F001" /></div>
          <div><label>Número *</label><input name="num" required /></div>
        </div>
      </div>
      <h3 style={{ margin: '16px 0 8px' }}>Productos</h3>
      {items.map((it, i) => (
        <div key={i} style={{ display: 'grid', gridTemplateColumns: '1fr 90px 110px auto', gap: 8, marginBottom: 8 }}>
          <select value={it.producto_id} onChange={(e) => { const p = DB.productos.find((x) => x.id === Number(e.target.value)); upd(i, { producto_id: p.id, costo_unitario: p.precio_compra }); }}>
            {DB.productos.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
          </select>
          <input type="number" min="1" value={it.cantidad} onChange={(e) => upd(i, { cantidad: Number(e.target.value) })} />
          <input type="number" min="0" step="0.01" value={it.costo_unitario} onChange={(e) => upd(i, { costo_unitario: Number(e.target.value) })} />
          <button type="button" className="btn sm d" onClick={() => setItems(items.filter((_, k) => k !== i))}>✕</button>
        </div>
      ))}
      <button type="button" className="btn sm" onClick={() => setItems([...items, { producto_id: DB.productos[0].id, cantidad: 1, costo_unitario: DB.productos[0].precio_compra }])}>+ Agregar producto</button>
      <div style={{ marginTop: 14 }}>
        <div className="tot"><span>Subtotal</span><span>{money(subtotal)}</span></div>
        <div className="tot"><span>IGV</span><span>{money(subtotal * IGV)}</span></div>
        <div className="tot big"><span>Total</span><span>{money(subtotal * (1 + IGV))}</span></div>
      </div>
      <div className="form" style={{ marginTop: 12 }}>
        <div className="full"><label>Observaciones</label><textarea name="obs" rows="2" /></div>
        <div className="chk full"><input type="checkbox" name="recibida" /><label style={{ margin: 0 }}>Marcar como recibida (ingresa al stock ahora)</label></div>
      </div>
    </Modal>
  );
}
