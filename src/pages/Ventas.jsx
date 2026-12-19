import { useEffect, useState } from 'react';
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
  const [loadingDet, setLoadingDet] = useState(false);
  const [estado, setEstado] = useState('');
  const [desde, setDesde] = useState('');
  const [hasta, setHasta] = useState('');
  const [rows, setRows] = useState(() => DB.ventas);
  const [loading, setLoading] = useState(false);

  const puedeAnular = ['ADMIN', 'SUPERVISOR'].includes(user.rol);

  const cargar = async () => {
    setLoading(true);
    try {
      const list = await API.listarVentas({
        estado: estado || undefined,
        desde: desde || undefined,
        hasta: hasta || undefined,
      });
      setRows(list);
    } catch (err) {
      toast(err.message, 'err');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargar();
  }, [estado, desde, hasta]);

  const verDetalle = async (v) => {
    setSel(v);
    setLoadingDet(true);
    try {
      const full = await API.obtenerVenta(v.id);
      if (full) setSel(full);
    } catch (err) {
      toast(err.message, 'err');
    } finally {
      setLoadingDet(false);
    }
  };

  const sortedRows = [...rows].sort((a, b) => new Date(b.fecha_venta) - new Date(a.fecha_venta));
  const detalleItems = sel?.detalle || sel?.detalles || sel?.items || [];

  return (
    <>
      <PageHead title="Ventas" sub="Historial de comprobantes emitidos">
        <input type="date" className="ctrl-sm" value={desde} onChange={(e) => setDesde(e.target.value)} title="Desde" />
        <input type="date" className="ctrl-sm" value={hasta} onChange={(e) => setHasta(e.target.value)} title="Hasta" />
        <select className="ctrl-md" value={estado} onChange={(e) => setEstado(e.target.value)}>
          <option value="">Todas</option>
          <option>COMPLETADA</option>
          <option>ANULADA</option>
        </select>
      </PageHead>
      <div className="card">
        {loading && !sortedRows.length ? (
          <div className="empty">Cargando…</div>
        ) : (
          <Table
            rows={sortedRows}
            cols={[
              { label: 'Comprobante', render: (v) => <b>{v.tipo_comprobante} {v.serie}-{v.numero_correlativo}</b> },
              { label: 'Fecha', render: (v) => fdate(v.fecha_venta) },
              { label: 'Cliente', render: (v) => byId('clientes', v.cliente_id)?.nombre_completo || 'Venta anónima' },
              { label: 'Cajero', render: (v) => byId('usuarios', v.usuario_id)?.username || `Usuario #${v.usuario_id}` },
              { label: 'Pago', k: 'metodo_pago' },
              { label: 'IGV', cls: 'r', render: (v) => money(v.igv) },
              { label: 'Total', cls: 'r', render: (v) => <b>{money(v.total)}</b> },
              { label: 'Estado', render: (v) => <EstadoBadge estado={v.estado} /> },
              { label: '', cls: 'r', render: (v) => <button className="btn sm" onClick={() => verDetalle(v)}>Detalle</button> },
            ]}
          />
        )}
      </div>
      {sel && (
        <Modal title={`${sel.tipo_comprobante} ${sel.serie}-${sel.numero_correlativo}`} onClose={() => setSel(null)}>
          <p className="muted">
            {fdate(sel.fecha_venta)} · {sel.metodo_pago}
            {sel.referencia_pago ? ` · ${sel.referencia_pago}` : ''}
          </p>
          {loadingDet && !detalleItems.length ? (
            <div className="empty">Cargando detalle…</div>
          ) : (
            <Table
              rows={detalleItems.map((d, i) => ({ ...d, id: d.id ?? i }))}
              cols={[
                { label: 'Producto', render: (d) => d.producto_nombre || byId('productos', d.producto_id)?.nombre || `Producto #${d.producto_id}` },
                { label: 'Cant.', cls: 'r', k: 'cantidad' },
                { label: 'P. unit.', cls: 'r', render: (d) => money(d.precio_unitario) },
                { label: 'Total', cls: 'r', render: (d) => money(d.total_linea ?? d.cantidad * d.precio_unitario) },
              ]}
            />
          )}
          <div style={{ marginTop: 12 }}>
            <div className="tot"><span>Subtotal</span><span>{money(sel.subtotal)}</span></div>
            <div className="tot"><span>IGV ({Number(sel.tasa_igv ?? 0.18) * 100}%)</span><span>{money(sel.igv)}</span></div>
            <div className="tot big"><span>Total</span><span>{money(sel.total)}</span></div>
            <div className="tot"><span>Recibido / Vuelto</span><span>{money(sel.monto_recibido)} / {money(sel.vuelto)}</span></div>
          </div>
          {puedeAnular && sel.estado === 'COMPLETADA' && (
            <button
              type="button"
              className="btn d"
              style={{ marginTop: 12 }}
              onClick={async () => {
                const motivo = prompt('Motivo de anulación (opcional):', 'Anulación solicitada en caja');
                if (motivo === null) return;
                try {
                  await API.anularVenta(sel.id, motivo);
                  toast('Venta anulada');
                  setSel(null);
                  await cargar();
                  refresh();
                } catch (err) {
                  toast(err.message, 'err');
                }
              }}
            >
              Anular venta
            </button>
          )}
        </Modal>
      )}
    </>
  );
}
