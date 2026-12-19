import { useCallback, useEffect, useState } from 'react';
import { API } from '../api/api';
import { MOCK_DB } from '../api/mockData';
import { useAuth } from '../auth';
import { Badge, BrandLogo, useToast } from '../components/ui';

export default function Login() {
  const { login, loginDemo } = useAuth();
  const toast = useToast();
  const [username, setU] = useState('');
  const [password, setP] = useState('');
  const [busy, setBusy] = useState(false);
  const [serverStatus, setServerStatus] = useState('checking'); // checking | ok | error

  const checkHealth = useCallback(() => {
    setServerStatus('checking');
    API.salud()
      .then(() => setServerStatus('ok'))
      .catch(() => setServerStatus('error'));
  }, []);

  useEffect(() => {
    checkHealth();
  }, [checkHealth]);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await login(username.trim(), password);
    } catch (err) {
      toast(err.message, 'err');
    } finally {
      setBusy(false);
    }
  };

  const enterDemo = (userOverride) => {
    loginDemo(userOverride ?? (username.trim() || 'admin.altoke'));
  };

  return (
    <div className="login">
      <form className="card" onSubmit={submit}>
        <BrandLogo />
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
          <h2>Iniciar sesión</h2>
          {serverStatus === 'ok' && <Badge kind="ok">API en línea</Badge>}
          {serverStatus === 'checking' && <Badge kind="info">Conectando…</Badge>}
          {serverStatus === 'error' && (
            <button type="button" onClick={checkHealth} style={{ background: 'none', border: 0, padding: 0, cursor: 'pointer' }} title="Reintentar conexión">
              <Badge kind="bad">Sin conexión · Reintentar</Badge>
            </button>
          )}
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
            {busy ? 'Ingresando…' : 'Ingresar (API)'}
          </button>
          <button
            type="button"
            className="btn"
            disabled={busy}
            onClick={() => enterDemo()}
          >
            Entrar en modo Demo (cualquier usuario)
          </button>
        </div>
        <div className="demo">
          Acceso rápido Demo (sin contraseña real):<br />
          {MOCK_DB.usuarios.map((u) => (
            <button
              type="button"
              key={u.id}
              className="btn sm"
              onClick={() => enterDemo(u.username)}
            >
              {u.username}
            </button>
          ))}
        </div>
      </form>
    </div>
  );
}
