import { useState } from 'react';
import { API, DB } from '../api/api';
import { useAuth } from '../auth';
import { EstadoBadge, Modal, PageHead, Table, useToast } from '../components/ui';
import { useRefresh } from '../hooks';
import { byId, fdate, money } from '../utils';

export default function Ventas() {
  const { user } = useAuth();
  const toast = useToast();
  const [, refresh] = useRefresh();
  const [sel, setSel] = useState(null);
  const [estado, setEstado] = useState('');
  const puedeAnular = ['ADMIN', 'SUPERVISOR'].includes(user.rol);
  const rows = [...DB.ventas].filter((v) => !estado || v.estado === estado).sort((a, b) => new Date(b.fecha_venta) - new Date(a.fecha_venta));

  return (
    <>
      <PageHead title="Ventas" sub="Historial de comprobantes emitidos">
        <select style={{ width: 160 }} value={estado} onChange={(e) => setEstado(e.target.value)}>
          <option value="">Todas</option><option>COMPLETADA</option><option>ANULADA</option>
        </select>
      </PageHead>
      <div className="card">
        <Table rows={rows} cols={[
          { label: 'Comprobante', render: (v) => <b>{v.tipo_comprobante} {v.serie}-{v.numero_correlativo}</b> },
          { label: 'Fecha', render: (v) => fdate(v.fecha_venta) },
          { label: 'Cliente', render: (v) => byId('clientes', v.cliente_id)?.nombre_completo || 'Venta anónima' },
          { label: 'Cajero', render: (v) => byId('usuarios', v.usuario_id)?.username },
          { label: 'Pago', k: 'metodo_pago' },
          { label: 'IGV', cls: 'r', render: (v) => money(v.igv) },
          { label: 'Total', cls: 'r', render: (v) => <b>{money(v.total)}</b> },
          { label: 'Estado', render: (v) => <EstadoBadge estado={v.estado} /> },
          { label: '', cls: 'r', render: (v) => <button className="btn sm" onClick={() => setSel(v)}>Detalle</button> },
        ]} />
      </div>
      {sel && (
        <Modal title={`${sel.tipo_comprobante} ${sel.serie}-${sel.numero_correlativo}`} onClose={() => setSel(null)}>
          <p className="muted">{fdate(sel.fecha_venta)} · {sel.metodo_pago}{sel.referencia_pago ? ` · ${sel.referencia_pago}` : ''}</p>
          <Table rows={sel.detalle.map((d, i) => ({ ...d, id: i }))} cols={[
            { label: 'Producto', render: (d) => byId('productos', d.producto_id)?.nombre },
            { label: 'Cant.', cls: 'r', k: 'cantidad' },
            { label: 'P. unit.', cls: 'r', render: (d) => money(d.precio_unitario) },
            { label: 'Total', cls: 'r', render: (d) => money(d.cantidad * d.precio_unitario) },
          ]} />
          <div style={{ marginTop: 12 }}>
            <div className="tot"><span>Subtotal</span><span>{money(sel.subtotal)}</span></div>
            <div className="tot"><span>IGV ({sel.tasa_igv * 100}%)</span><span>{money(sel.igv)}</span></div>
            <div className="tot big"><span>Total</span><span>{money(sel.total)}</span></div>
            <div className="tot"><span>Recibido / Vuelto</span><span>{money(sel.monto_recibido)} / {money(sel.vuelto)}</span></div>
          </div>
          {puedeAnular && sel.estado === 'COMPLETADA' && (
            <button type="button" className="btn d" style={{ marginTop: 12 }} onClick={async () => {
              if (!confirm('¿Anular esta venta? El stock será devuelto.')) return;
              await API.anularVenta(sel.id, user.id); toast('Venta anulada'); setSel(null); refresh();
            }}>Anular venta</button>
          )}
        </Modal>
      )}
    </>
  );
}
