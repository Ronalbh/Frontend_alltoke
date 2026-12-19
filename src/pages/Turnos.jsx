import { useEffect, useState } from 'react';
import { API, DB } from '../api/api';
import { useAuth } from '../auth';
import Crud from '../components/Crud';
import { EstadoBadge, Modal, PageHead, Table, useToast } from '../components/ui';
import { useRefresh } from '../hooks';
import { byId, fdate, money } from '../utils';

export default function Turnos() {
  const { user } = useAuth();
  const toast = useToast();
  const [, refresh] = useRefresh();
  const [cerrando, setCerrando] = useState(null);
  const [abriendo, setAbriendo] = useState(false);
  const [tab, setTab] = useState('turnos');
  const verTodos = ['ADMIN', 'SUPERVISOR'].includes(user.rol);

  useEffect(() => {
    let active = true;
    Promise.all([API.listarTurnos(), API.list('cajas')])
      .then(() => { if (active) refresh(); })
      .catch((err) => { if (active) toast(err.message, 'err'); });
    return () => { active = false; };
  }, []);

  if (tab === 'cajas' && verTodos) {
    return (
      <>
        <div className="cats" style={{ marginTop: 0 }}>
          <button className="chip" onClick={() => setTab('turnos')}>💵 Turnos de caja</button>
          <button className="chip on" onClick={() => setTab('cajas')}>🖥️ Cajas registradoras</button>
        </div>
        <Crud
          title="Cajas registradoras"
          sub="Terminales POS disponibles en la tienda"
          col="cajas"
          createLabel="+ Nueva caja"
          searchKeys={['codigo', 'nombre', 'ubicacion']}
          columns={[
            { label: 'Código', render: (r) => <b>{r.codigo}</b> },
            { label: 'Nombre', k: 'nombre' },
            { label: 'Ubicación', k: 'ubicacion' },
          ]}
          fields={[
            { k: 'codigo', label: 'Código', required: true, pattern: '.{2,20}' },
            { k: 'nombre', label: 'Nombre', required: true, pattern: '.{2,60}' },
            { k: 'ubicacion', label: 'Ubicación', full: true },
            { k: 'activo', label: 'Activa', type: 'checkbox' },
          ]}
        />
      </>
    );
  }

  const rows = [...DB.turnos_caja]
    .filter((t) => verTodos || t.usuario_id === user.id)
    .sort((a, b) => new Date(b.fecha_apertura) - new Date(a.fecha_apertura));
  const tieneAbierto = DB.turnos_caja.some((t) => t.usuario_id === user.id && t.estado === 'ABIERTO');

  return (
    <>
      {verTodos && (
        <div className="cats" style={{ marginTop: 0 }}>
          <button className="chip on" onClick={() => setTab('turnos')}>💵 Turnos de caja</button>
          <button className="chip" onClick={() => setTab('cajas')}>🖥️ Cajas registradoras</button>
        </div>
      )}
      <PageHead title="Turnos de caja" sub="Apertura, recaudación y arqueo de cierre">
        {!tieneAbierto && (
          <button className="btn p" onClick={() => setAbriendo(true)}>+ Abrir turno</button>
        )}
      </PageHead>
      <div className="card">
        <Table
          rows={rows}
          cols={[
            { label: 'Turno', render: (t) => <b>{t.codigo_turno}</b> },
            { label: 'Caja', render: (t) => byId('cajas', t.caja_id)?.codigo || `Caja #${t.caja_id}` },
            { label: 'Cajero', render: (t) => byId('usuarios', t.usuario_id)?.nombre_completo || `Usuario #${t.usuario_id}` },
            { label: 'Apertura', render: (t) => fdate(t.fecha_apertura) },
            { label: 'Cierre', render: (t) => fdate(t.fecha_cierre) },
            { label: 'Inicial', cls: 'r', render: (t) => money(t.monto_inicial) },
            { label: 'Efectivo', cls: 'r', render: (t) => money(t.total_ventas_efectivo) },
            { label: 'Digital', cls: 'r', render: (t) => money(t.total_ventas_digital) },
            {
              label: 'Diferencia',
              cls: 'r',
              render: (t) =>
                t.diferencia == null ? (
                  '—'
                ) : (
                  <span style={{ color: t.diferencia < 0 ? 'var(--red)' : t.diferencia > 0 ? 'var(--green)' : undefined }}>
                    {money(t.diferencia)}
                  </span>
                ),
            },
            { label: 'Estado', render: (t) => <EstadoBadge estado={t.estado} /> },
            {
              label: '',
              cls: 'r',
              render: (t) =>
                t.estado === 'ABIERTO' &&
                (verTodos || t.usuario_id === user.id) && (
                  <button className="btn sm p" onClick={() => setCerrando(t)}>Cerrar turno</button>
                ),
            },
          ]}
        />
      </div>
      {abriendo && (
        <Modal
          title="Abrir turno de caja"
          submit="Abrir turno"
          onClose={() => setAbriendo(false)}
          onSubmit={async (fd) => {
            await API.abrirTurno({
              caja_id: Number(fd.get('caja')),
              monto_inicial: Number(fd.get('monto')),
            });
            toast('Turno abierto');
            refresh();
          }}
        >
          <div className="form">
            <div>
              <label>Caja *</label>
              <select name="caja" required>
                {DB.cajas.filter((c) => c.activo).map((c) => (
                  <option key={c.id} value={c.id}>{c.codigo} · {c.nombre}</option>
                ))}
              </select>
            </div>
            <div>
              <label>Fondo inicial (S/) *</label>
              <input name="monto" type="number" step="0.01" min="0" defaultValue="200" required />
            </div>
          </div>
        </Modal>
      )}
      {cerrando && (
        <Modal
          title={`Cerrar ${cerrando.codigo_turno}`}
          submit="Cerrar turno"
          onClose={() => setCerrando(null)}
          onSubmit={async (fd) => {
            await API.cerrarTurno(cerrando.id, Number(fd.get('real')), fd.get('obs'));
            toast('Turno cerrado');
            refresh();
          }}
        >
          <p>
            Efectivo esperado: <b>{money(Number(cerrando.monto_inicial) + Number(cerrando.total_ventas_efectivo))}</b>{' '}
            (fondo inicial + ventas en efectivo)
          </p>
          <div className="form">
            <div>
              <label>Efectivo contado (S/) *</label>
              <input name="real" type="number" step="0.01" min="0" required />
            </div>
            <div className="full">
              <label>Observaciones</label>
              <textarea name="obs" rows="2" />
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}
