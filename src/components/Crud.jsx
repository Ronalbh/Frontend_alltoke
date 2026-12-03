import { useState } from 'react';
import { API, DB } from '../api/api';
import { readForm } from '../utils';
import { Badge, Field, Modal, PageHead, Table, useToast } from './ui';
import { useRefresh } from '../hooks';

/* Pantalla CRUD genérica: tabla + búsqueda + modal de alta/edición + activar/desactivar */
export default function Crud({ title, sub, col, columns, fields, searchKeys = [], canEdit = true, filters, createLabel = '+ Nuevo', validate }) {
  const [, refresh] = useRefresh();
  const toast = useToast();
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('');
  const [editing, setEditing] = useState(null); // null | {} (nuevo) | registro

  let rows = DB[col].filter((r) => searchKeys.some((k) => String(r[k] ?? '').toLowerCase().includes(q.toLowerCase())) || !q);
  if (filters && filter) rows = rows.filter((r) => filters.test(r, filter));

  const save = async (fd) => {
    const data = { ...(editing.id ? { id: editing.id } : {}), ...readForm(fd, fields) };
    validate?.(data);
    await API.save(col, data);
    toast(editing.id ? 'Registro actualizado' : 'Registro creado');
    refresh();
  };

  const cols = [
    ...columns,
    { label: 'Estado', render: (r) => <Badge kind={r.activo ? 'ok' : 'bad'}>{r.activo ? 'Activo' : 'Inactivo'}</Badge> },
    ...(canEdit ? [{
      label: '', cls: 'r', render: (r) => (
        <>
          <button className="btn sm" onClick={() => setEditing(r)}>Editar</button>{' '}
          <button className="btn sm d" onClick={async () => { await API.toggle(col, r.id); refresh(); }}>{r.activo ? 'Desactivar' : 'Activar'}</button>
        </>
      ),
    }] : []),
  ];

  return (
    <>
      <PageHead title={title} sub={sub}>
        <input className="search" placeholder="Buscar…" value={q} onChange={(e) => setQ(e.target.value)} />
        {filters && (
          <select style={{ width: 200 }} value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="">{filters.label}</option>
            {filters.options().map((o) => <option key={o.v} value={o.v}>{o.t}</option>)}
          </select>
        )}
        {canEdit && <button className="btn p" onClick={() => setEditing({})}>{createLabel}</button>}
      </PageHead>
      <div className="card"><Table cols={cols} rows={rows} /></div>
      {editing && (
        <Modal title={editing.id ? `Editar ${title.toLowerCase()}` : createLabel.replace('+ ', '')} onClose={() => setEditing(null)} onSubmit={save}>
          <div className="form">{fields.map((f) => <Field key={f.k} f={f} value={editing.id ? editing : null} />)}</div>
        </Modal>
      )}
    </>
  );
}
