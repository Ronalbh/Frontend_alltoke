import { useEffect, useState } from 'react';
import { API } from '../api/api';
import { useAuth } from '../auth';
import { Badge, BrandLogo, useToast } from '../components/ui';

export default function Login() {
  const { login } = useAuth();
  const toast = useToast();
  const [username, setU] = useState('');
  const [password, setP] = useState('');
  const [busy, setBusy] = useState(false);
  const [serverStatus, setServerStatus] = useState('checking'); // checking | ok | error

  useEffect(() => {
    let active = true;
    API.salud()
      .then(() => { if (active) setServerStatus('ok'); })
      .catch(() => { if (active) setServerStatus('error'); });
    return () => { active = false; };
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await login(username.trim(), password);
    } catch (err) {
      toast(err.message, 'err');
      setBusy(false);
    }
  };

  return (
    <div className="login">
      <form className="card" onSubmit={submit}>
        <BrandLogo />
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <h2>Iniciar sesión</h2>
          {serverStatus === 'ok' && <Badge kind="ok">API en línea</Badge>}
          {serverStatus === 'checking' && <Badge kind="info">Conectando…</Badge>}
          {serverStatus === 'error' && <Badge kind="bad">Sin conexión</Badge>}
        </div>
        <div className="grid">
          <div>
            <label>Usuario</label>
            <input value={username} onChange={(e) => setU(e.target.value)} autoFocus required />
          </div>
          <div>
            <label>Contraseña</label>
            <input type="password" value={password} onChange={(e) => setP(e.target.value)} required />
          </div>
          <button className="btn p" disabled={busy}>
            {busy ? 'Ingresando…' : 'Ingresar'}
          </button>
        </div>
      </form>
    </div>
  );
}
