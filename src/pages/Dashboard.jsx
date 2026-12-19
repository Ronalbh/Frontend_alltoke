import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { API, DB } from '../api/api';
import { Badge, EstadoBadge, PageHead, Table, useToast } from '../components/ui';
import { useAuth } from '../auth';
import { useRefresh } from '../hooks';
import { byId, fdate, money } from '../utils';

export default function Dashboard() {
  const { user } = useAuth();
  const toast = useToast();
  const [, refresh] = useRefresh();
  const [dash, setDash] = useState(null);

  useEffect(() => {
    let active = true;
    Promise.all([API.sync(), API.dashboard().catch(() => null)])
      .then(([, d]) => {
        if (!active) return;
        if (d) setDash(d);
        refresh();
      })
      .catch((err) => {
        if (active) toast(err.message, 'err');
      });
    return () => { active = false; };
  }, []);

  const hoy = new Date().toDateString();
  const ok = DB.ventas.filter((v) => v.estado === 'COMPLETADA');
  const ventasHoy = ok.filter((v) => new Date(v.fecha_venta).toDateString() === hoy);
  const bajo = Array.isArray(dash?.productos_bajo_stock)
    ? dash.productos_bajo_stock
    : DB.productos
        .filter((p) => p.activo && p.stock_actual <= p.stock_minimo)
        .sort((a, b) => (b.stock_minimo - b.stock_actual) - (a.stock_minimo - a.stock_actual));
  const turno = dash?.turno_abierto ?? DB.turnos_caja.find((t) => t.estado === 'ABIERTO');
  const porMetodo = Object.entries(
    ok.reduce((m, v) => ({ ...m, [v.metodo_pago]: (m[v.metodo_pago] || 0) + Number(v.total || 0) }), {})
  ).sort((a, b) => b[1] - a[1]);
  const max = porMetodo[0]?.[1] || 1;
  const pendientes = dash?.compras_pendientes ?? DB.compras.filter((c) => c.estado === 'PENDIENTE').length;

  const totalHoy = dash?.ventas_hoy_total ?? ventasHoy.reduce((s, v) => s + Number(v.total || 0), 0);
  const cantHoy = dash?.ventas_hoy_cantidad ?? ventasHoy.length;
  const totalRecaudado = dash?.total_recaudado ?? ok.reduce((s, v) => s + Number(v.total || 0), 0);
  const totalIgv = dash?.total_igv ?? ok.reduce((s, v) => s + Number(v.igv || 0), 0);

  return (
    <>
      <PageHead title={`Hola, ${(user.nombre_completo || user.username).split(' ')[0]} 👋`} sub="Resumen de la tienda" />
      <div className="grid g4" style={{ marginBottom: 14 }}>
        <div className="card kpi">
          <div className="l">Ventas de hoy</div>
          <div className="v">{money(totalHoy)}</div>
          <div className="s">{cantHoy} comprobantes</div>
        </div>
        <div className="card kpi">
          <div className="l">Recaudado total</div>
          <div className="v">{money(totalRecaudado)}</div>
          <div className="s">IGV: {money(totalIgv)}</div>
        </div>
        <div className="card kpi">
          <div className="l">Stock bajo</div>
          <div className="v" style={{ color: bajo.length ? 'var(--red)' : undefined }}>{bajo.length}</div>
          <div className="s">productos por reponer</div>
        </div>
        <div className="card kpi">
          <div className="l">Turno de caja</div>
          <div className="v">{turno ? 'Abierto' : 'Cerrado'}</div>
          <div className="s">
            {turno
              ? `${byId('cajas', turno.caja_id)?.codigo || `Caja #${turno.caja_id}`} · ${byId('usuarios', turno.usuario_id)?.username || ''}`
              : 'Sin turno activo'}
            {pendientes ? ` · ${pendientes} compra(s) pendiente(s)` : ''}
          </div>
        </div>
      </div>
      <div className="grid g2">
        <div className="card">
          <div className="card-head">
            <h3>⚠️ Alertas de stock bajo</h3>
            <Link to="/inventario">Ver inventario →</Link>
          </div>
          <Table
            rows={bajo}
            empty="Todo en orden ✅"
            cols={[
              { label: 'Producto', k: 'nombre' },
              { label: 'Stock', cls: 'r', render: (r) => <Badge kind="bad">{r.stock_actual} / {r.stock_minimo}</Badge> },
              { label: 'Faltan', cls: 'r', render: (r) => r.stock_minimo - r.stock_actual },
            ]}
          />
        </div>
        <div className="card">
          <h3>Recaudación por método de pago</h3>
          {!porMetodo.length && <div className="empty">Sin ventas registradas</div>}
          {porMetodo.map(([m, t]) => (
            <div className="hbar" key={m}>
              <span>{m}</span>
              <div><div className="bar" style={{ width: `${(t / max) * 100}%` }} /></div>
              <b className="r">{money(t)}</b>
            </div>
          ))}
        </div>
      </div>
      <div className="card" style={{ marginTop: 14 }}>
        <div className="card-head">
          <h3>Últimas ventas</h3>
          <Link to="/ventas">Ver todas →</Link>
        </div>
        <Table
          rows={[...DB.ventas].sort((a, b) => new Date(b.fecha_venta) - new Date(a.fecha_venta)).slice(0, 5)}
          cols={[
            { label: 'Comprobante', render: (v) => `${v.tipo_comprobante} ${v.serie}-${v.numero_correlativo}` },
            { label: 'Fecha', render: (v) => fdate(v.fecha_venta) },
            { label: 'Cliente', render: (v) => byId('clientes', v.cliente_id)?.nombre_completo || 'Anónimo' },
            { label: 'Pago', k: 'metodo_pago' },
            { label: 'Total', cls: 'r', render: (v) => <b>{money(v.total)}</b> },
            { label: 'Estado', render: (v) => <EstadoBadge estado={v.estado} /> },
          ]}
        />
      </div>
    </>
  );
}
