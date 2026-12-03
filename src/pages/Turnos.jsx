import { useState } from 'react';
import { API, DB } from '../api/api';
import { useAuth } from '../auth';
import { EstadoBadge, Modal, PageHead, Table, useToast } from '../components/ui';
import { useRefresh } from '../hooks';
import { byId, fdate, money } from '../utils';

export default function Turnos() {
  const { user } = useAuth();
  const toast = useToast();
  const [, refresh] = useRefresh();
  const [cerrando, setCerrando] = useState(null);
  const verTodos = ['ADMIN', 'SUPERVISOR'].includes(user.rol);
  const rows = [...DB.turnos_caja].filter((t) => verTodos || t.usuario_id === user.id).sort((a, b) => new Date(b.fecha_apertura) - new Date(a.fecha_apertura));

  return (
    <>
      <PageHead title="Turnos de caja" sub="Apertura, recaudación y arqueo de cierre" />
      <div className="card">
        <Table rows={rows} cols={[
          { label: 'Turno', render: (t) => <b>{t.codigo_turno}</b> },
          { label: 'Caja', render: (t) => byId('cajas', t.caja_id)?.codigo },
          { label: 'Cajero', render: (t) => byId('usuarios', t.usuario_id)?.nombre_completo },
          { label: 'Apertura', render: (t) => fdate(t.fecha_apertura) },
          { label: 'Cierre', render: (t) => fdate(t.fecha_cierre) },
          { label: 'Inicial', cls: 'r', render: (t) => money(t.monto_inicial) },
          { label: 'Efectivo', cls: 'r', render: (t) => money(t.total_ventas_efectivo) },
          { label: 'Digital', cls: 'r', render: (t) => money(t.total_ventas_digital) },
          { label: 'Diferencia', cls: 'r', render: (t) => (t.diferencia == null ? '—' : <span style={{ color: t.diferencia < 0 ? 'var(--red)' : t.diferencia > 0 ? 'var(--green)' : undefined }}>{money(t.diferencia)}</span>) },
          { label: 'Estado', render: (t) => <EstadoBadge estado={t.estado} /> },
          { label: '', cls: 'r', render: (t) => t.estado === 'ABIERTO' && (verTodos || t.usuario_id === user.id) && <button className="btn sm p" onClick={() => setCerrando(t)}>Cerrar turno</button> },
        ]} />
      </div>
      {cerrando && (
        <Modal title={`Cerrar ${cerrando.codigo_turno}`} submit="Cerrar turno" onClose={() => setCerrando(null)}
          onSubmit={async (fd) => { await API.cerrarTurno(cerrando.id, Number(fd.get('real')), fd.get('obs')); toast('Turno cerrado'); refresh(); }}>
          <p>Efectivo esperado: <b>{money(cerrando.monto_inicial + cerrando.total_ventas_efectivo)}</b> (fondo inicial + ventas en efectivo)</p>
          <div className="form">
            <div><label>Efectivo contado (S/) *</label><input name="real" type="number" step="0.01" min="0" required /></div>
            <div className="full"><label>Observaciones</label><textarea name="obs" rows="2" /></div>
          </div>
        </Modal>
      )}
    </>
  );
}
