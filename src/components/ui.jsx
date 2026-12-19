import { createContext, useCallback, useContext, useState } from 'react';
import { ESTADO_KIND } from '../utils';

/* ---------- Toast ---------- */
const ToastCtx = createContext(() => {});
export const useToast = () => useContext(ToastCtx);
export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const push = useCallback((msg, kind = 'ok') => {
    const id = Math.random();
    setItems((l) => [...l, { id, msg, kind }]);
    setTimeout(() => setItems((l) => l.filter((x) => x.id !== id)), 3200);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div id="toast-root">{items.map((t) => <div key={t.id} className={`toast ${t.kind}`}>{t.msg}</div>)}</div>
    </ToastCtx.Provider>
  );
}

/* ---------- Badge ---------- */
export const Badge = ({ kind = '', children }) => <span className={`badge ${kind}`}>{children}</span>;
export const EstadoBadge = ({ estado }) => <Badge kind={ESTADO_KIND[estado] || ''}>{estado}</Badge>;

/* ---------- Modal ---------- */
export function Modal({ title, onClose, onSubmit, submit = 'Guardar', wide, children }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const handle = async (e) => {
    e.preventDefault();
    if (!onSubmit) return onClose();
    setBusy(true);
    try { await onSubmit(new FormData(e.currentTarget)); onClose(); }
    catch (err) { toast(err.message, 'err'); setBusy(false); }
  };
  return (
    <div className="ov">
      <form className={`modal ${wide ? 'wide' : ''}`} onSubmit={handle}>
        <header><h3>{title}</h3><button type="button" className="btn sm" onClick={onClose}>✕</button></header>
        <div className="bd">{children}</div>
        <footer>
          <button type="button" className="btn" onClick={onClose}>{onSubmit ? 'Cancelar' : 'Cerrar'}</button>
          {onSubmit && <button className="btn p" disabled={busy}>{busy ? 'Guardando…' : submit}</button>}
        </footer>
      </form>
    </div>
  );
}

/* ---------- Campo de formulario ---------- */
export function Field({ f, value }) {
  const v = f.type === 'password' ? '' : (value?.[f.k] ?? f.default ?? '');
  const req = typeof f.required === 'function' ? f.required(value) : f.required;
  const opts = typeof f.options === 'function' ? f.options() : f.options;
  if (f.type === 'checkbox') {
    const checked = value ? !!value[f.k] : f.default !== false;
    return <div className="chk full"><input type="checkbox" name={f.k} defaultChecked={checked} /><label style={{ margin: 0 }}>{f.label}</label></div>;
  }
  let input;
  if (f.type === 'select') {
    input = (
      <select name={f.k} required={req} defaultValue={v}>
        {!req && <option value="">—</option>}
        {opts.map((o) => <option key={o.v} value={o.v}>{o.t}</option>)}
      </select>
    );
  } else if (f.type === 'textarea') {
    input = <textarea name={f.k} rows="2" required={req} defaultValue={v} />;
  } else {
    input = <input name={f.k} type={f.type || 'text'} step={f.step} min={f.min} minLength={f.minLength} maxLength={f.maxLength} pattern={f.pattern} placeholder={typeof f.ph === 'function' ? f.ph(value) : f.ph} required={req} defaultValue={v} />;
  }
  return <div className={f.full ? 'full' : ''}><label>{f.label}{req && ' *'}</label>{input}</div>;
}

/* ---------- Tabla ---------- */
export function Table({ cols, rows, empty = 'Sin registros' }) {
  if (!rows.length) return <div className="empty">{empty}</div>;
  return (
    <div className="tw">
      <table>
        <thead><tr>{cols.map((c) => <th key={c.label} className={c.cls}>{c.label}</th>)}</tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>{cols.map((c) => <td key={c.label} className={c.cls}>{c.render ? c.render(r) : r[c.k]}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export const BrandLogo = () => (
  <div className="logo">
    <img src="/logo.jpg" alt="Logo Al Toke" />
    <span>Al Toke</span>
  </div>
);

export const PageHead = ({ title, sub, children }) => (
  <div className="top">
    <div><h1>{title}</h1>{sub && <p>{sub}</p>}</div>
    <div className="actions">{children}</div>
  </div>
);
