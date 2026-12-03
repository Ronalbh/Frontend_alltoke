import { useState } from 'react';
import { DB } from '../api/api';
import { useAuth } from '../auth';
import { useToast } from '../components/ui';

export default function Login() {
  const { login } = useAuth();
  const toast = useToast();
  const [username, setU] = useState('');
  const [password, setP] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try { await login(username, password); } catch (err) { toast(err.message, 'err'); setBusy(false); }
  };

  return (
    <div className="login">
      <form className="card" onSubmit={submit}>
        <div className="logo"><i>⚡</i> Al Toke</div>
        <h2 style={{ marginBottom: 14 }}>Iniciar sesión</h2>
        <div className="grid">
          <div><label>Usuario</label><input value={username} onChange={(e) => setU(e.target.value)} autoFocus required /></div>
          <div><label>Contraseña</label><input type="password" value={password} onChange={(e) => setP(e.target.value)} required /></div>
          <button className="btn p" disabled={busy}>{busy ? 'Ingresando…' : 'Ingresar'}</button>
        </div>
        <div className="demo">
          Demo (cualquier contraseña):<br />
          {DB.usuarios.map((u) => (
            <button type="button" key={u.id} className="btn sm" onClick={() => { setU(u.username); setP('demo'); }}>{u.username}</button>
          ))}
        </div>
      </form>
    </div>
  );
}
