import { useEffect, useState } from 'react';
import { API, DB } from '../api/api';
import { Badge, Modal, PageHead, Table, useToast } from '../components/ui';
import { useRefresh } from '../hooks';
import { byId, fdate } from '../utils';

const TIPOS = ['AJUSTE_POSITIVO', 'AJUSTE_NEGATIVO', 'MERMA', 'DEVOLUCION_PROVEEDOR', 'DEVOLUCION_CLIENTE'];
const ENTRADAS = ['ENTRADA_COMPRA', 'AJUSTE_POSITIVO', 'DEVOLUCION_CLIENTE'];

export default function Inventario() {
  const toast = useToast();
  const [, refresh] = useRefresh();
  const [open, setOpen] = useState(false);
  const [pid, setPid] = useState('');
  const [tipo, setTipo] = useState('');
  const [rows, setRows] = useState(() => DB.movimientos_inventario);
  const [loading, setLoading] = useState(false);

  const cargar = async () => {
    setLoading(true);
    try {
      const list = await API.listarMovimientos({
        producto_id: pid || undefined,
        tipo: tipo || undefined,
      });
      setRows(list);
    } catch (err) {
      toast(err.message, 'err');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    API.list('productos').then(() => refresh()).catch(() => {});
  }, []);

  useEffect(() => {
    cargar();
  }, [pid, tipo]);

  const sorted = [...rows].sort((a, b) => new Date(b.fecha_movimiento) - new Date(a.fecha_movimiento));

  return (
    <>
      <PageHead title="Inventario · Kardex" sub="Historial de entradas, salidas, mermas y ajustes">
        <select className="ctrl-lg" value={pid} onChange={(e) => setPid(e.target.value)}>
          <option value="">Todos los productos</option>
          {DB.productos.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
        </select>
        <select className="ctrl-md" value={tipo} onChange={(e) => setTipo(e.target.value)}>
          <option value="">Todos los tipos</option>
          {[...ENTRADAS, 'SALIDA_VENTA', 'AJUSTE_NEGATIVO', 'DEVOLUCION_PROVEEDOR', 'MERMA']
            .filter((v, i, a) => a.indexOf(v) === i)
            .map((t) => <option key={t}>{t}</option>)}
        </select>
        <button className="btn p" onClick={() => setOpen(true)}>+ Ajuste / merma</button>
      </PageHead>
      <div className="card">
        {loading && !sorted.length ? (
          <div className="empty">Cargando…</div>
        ) : (
          <Table
            rows={sorted}
            cols={[
              { label: 'Fecha', render: (m) => fdate(m.fecha_movimiento) },
              { label: 'Producto', render: (m) => byId('productos', m.producto_id)?.nombre || `Producto #${m.producto_id}` },
              { label: 'Tipo', render: (m) => <Badge kind={ENTRADAS.includes(m.tipo_movimiento) ? 'ok' : 'warn'}>{m.tipo_movimiento}</Badge> },
              { label: 'Anterior', cls: 'r', k: 'stock_anterior' },
              { label: 'Cant.', cls: 'r', render: (m) => <b>{ENTRADAS.includes(m.tipo_movimiento) ? '+' : '−'}{m.cantidad}</b> },
              { label: 'Nuevo', cls: 'r', k: 'stock_nuevo' },
              { label: 'Responsable', render: (m) => byId('usuarios', m.usuario_id)?.username || `Usuario #${m.usuario_id}` },
              { label: 'Motivo', k: 'motivo' },
            ]}
          />
        )}
      </div>
      {open && (
        <Modal
          title="Registrar movimiento de inventario"
          onClose={() => setOpen(false)}
          onSubmit={async (fd) => {
            await API.ajusteInventario({
              producto_id: Number(fd.get('p')),
              tipo: fd.get('t'),
              cantidad: Number(fd.get('c')),
              motivo: fd.get('m'),
            });
            toast('Movimiento registrado');
            await cargar();
            refresh();
          }}
        >
          <div className="form">
            <div className="full">
              <label>Producto *</label>
              <select name="p" required>
                {DB.productos.map((p) => (
                  <option key={p.id} value={p.id}>{p.nombre} (stock {p.stock_actual})</option>
                ))}
              </select>
            </div>
            <div>
              <label>Tipo *</label>
              <select name="t" required>{TIPOS.map((t) => <option key={t}>{t}</option>)}</select>
            </div>
            <div>
              <label>Cantidad *</label>
              <input name="c" type="number" min="1" required />
            </div>
            <div className="full">
              <label>Motivo *</label>
              <textarea name="m" rows="2" required />
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}
