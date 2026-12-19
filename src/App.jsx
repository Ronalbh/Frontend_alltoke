import { useState } from 'react';
import { HashRouter, NavLink, Navigate, Route, Routes } from 'react-router-dom';
import { API, DB } from './api/api';
import { AuthProvider, useAuth } from './auth';
import { ToastProvider, BrandLogo, Modal, useToast } from './components/ui';
import { useRefresh } from './hooks';
import { ACCESS } from './utils';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import POS from './pages/POS';
import Ventas from './pages/Ventas';
import Turnos from './pages/Turnos';
import Inventario from './pages/Inventario';
import Compras from './pages/Compras';
import { Categorias, Clientes, Productos, Proveedores, Usuarios } from './pages/Catalogos';

const MENU = [
  { grp: 'General', items: [['dashboard', '📊', 'Dashboard']] },
  { grp: 'Caja', items: [['pos', '🛒', 'Punto de venta'], ['ventas', '🧾', 'Ventas'], ['turnos', '💵', 'Turnos de caja']] },
  { grp: 'Inventario', items: [['productos', '📦', 'Productos'], ['categorias', '🏷️', 'Categorías'], ['inventario', '📋', 'Kardex'], ['compras', '🚚', 'Compras'], ['proveedores', '🏭', 'Proveedores']] },
  { grp: 'Gestión', items: [['clientes', '👥', 'Clientes'], ['usuarios', '🔐', 'Usuarios']] },
];

function Shell() {
  const { user, logout, syncData, syncing, demo } = useAuth();
  const toast = useToast();
  const [, refresh] = useRefresh();
  const [changingPass, setChangingPass] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const allowed = ACCESS[user.rol] || ['dashboard'];
  const rolNombre = DB.roles.find((r) => r.id === user.rol_id)?.nombre || user.rol;
  const canEditCatalog = ['ADMIN', 'SUPERVISOR', 'ALMACENERO'].includes(user.rol);
  const guard = (key, el) => (allowed.includes(key) ? el : <Navigate to="/dashboard" replace />);

  return (
    <div className="shell">
      <header className="topbar">
        <button
          type="button"
          className="menu-btn"
          aria-label="Abrir menú"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen(true)}
        >
          ☰
        </button>
        <BrandLogo />
        <span className="topbar-user">{user.username}</span>
      </header>
      {menuOpen && <div className="side-ov" onClick={() => setMenuOpen(false)} />}
      <aside className={`side ${menuOpen ? 'open' : ''}`}>
        <div className="side-head">
          <BrandLogo />
          <button
            type="button"
            className="side-close"
            aria-label="Cerrar menú"
            onClick={() => setMenuOpen(false)}
          >
            ✕
          </button>
        </div>
        {MENU.map((g) => {
          const items = g.items.filter(([k]) => allowed.includes(k));
          return items.length ? (
            <div key={g.grp}>
              <div className="grp">{g.grp}</div>
              {items.map(([k, ico, label]) => (
                <NavLink
                  key={k}
                  to={`/${k}`}
                  className={({ isActive }) => (isActive ? 'on' : '')}
                  onClick={() => setMenuOpen(false)}
                >
                  {ico} {label}
                </NavLink>
              ))}
            </div>
          ) : null;
        })}
        <div className="who">
          <b>{user.nombre_completo}</b>
          {rolNombre}{demo ? ' · Demo' : ''}
          {demo ? (
            <button
              className="btn sm"
              onClick={() => {
                if (confirm('¿Restablecer los datos de demostración?')) {
                  API.resetDemo();
                  refresh();
                  toast('Datos demo restablecidos');
                  setMenuOpen(false);
                }
              }}
            >
              Reset demo
            </button>
          ) : (
            <>
              <button
                className="btn sm"
                disabled={syncing}
                onClick={async () => {
                  try {
                    await syncData();
                    refresh();
                    toast('Datos actualizados');
                    setMenuOpen(false);
                  } catch (err) {
                    toast(err.message, 'err');
                  }
                }}
              >
                {syncing ? 'Sincronizando…' : '🔄 Sincronizar'}
              </button>
              <button
                className="btn sm"
                style={{ marginTop: 4 }}
                onClick={() => {
                  setMenuOpen(false);
                  setChangingPass(true);
                }}
              >
                🔑 Cambiar clave
              </button>
            </>
          )}
          <button className="btn sm" style={{ marginTop: 4 }} onClick={logout}>
            Cerrar sesión
          </button>
        </div>
      </aside>
      <main className="main">
        <Routes>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/pos" element={guard('pos', <POS />)} />
          <Route path="/ventas" element={guard('ventas', <Ventas />)} />
          <Route path="/turnos" element={guard('turnos', <Turnos />)} />
          <Route path="/productos" element={guard('productos', <Productos canEdit={canEditCatalog} />)} />
          <Route path="/categorias" element={guard('categorias', <Categorias canEdit={canEditCatalog} />)} />
          <Route path="/inventario" element={guard('inventario', <Inventario />)} />
          <Route path="/compras" element={guard('compras', <Compras />)} />
          <Route path="/proveedores" element={guard('proveedores', <Proveedores canEdit={canEditCatalog} />)} />
          <Route path="/clientes" element={guard('clientes', <Clientes canEdit />)} />
          <Route path="/usuarios" element={guard('usuarios', <Usuarios />)} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </main>
      {changingPass && (
        <Modal
          title="Cambiar contraseña"
          submit="Actualizar"
          onClose={() => setChangingPass(false)}
          onSubmit={async (fd) => {
            const actual = fd.get('actual');
            const nueva = fd.get('nueva');
            const confirmar = fd.get('confirmar');
            if (nueva !== confirmar) throw new Error('Las nuevas contraseñas no coinciden');
            await API.cambiarPassword(actual, nueva);
            toast('Contraseña actualizada correctamente');
          }}
        >
          <div className="form">
            <div className="full">
              <label>Contraseña actual *</label>
              <input name="actual" type="password" required />
            </div>
            <div>
              <label>Nueva contraseña *</label>
              <input name="nueva" type="password" minLength={8} maxLength={72} required placeholder="Mínimo 8 caracteres" />
            </div>
            <div>
              <label>Confirmar nueva contraseña *</label>
              <input name="confirmar" type="password" minLength={8} maxLength={72} required />
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

function Gate() {
  const { user, ready } = useAuth();
  if (!ready) {
    return (
      <div className="login">
        <div className="card" style={{ textAlign: 'center' }}>
          <BrandLogo />
          <p className="muted">Cargando sesión y datos del servidor…</p>
        </div>
      </div>
    );
  }
  return user ? <Shell /> : <Login />;
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <HashRouter>
          <Gate />
        </HashRouter>
      </AuthProvider>
    </ToastProvider>
  );
}
