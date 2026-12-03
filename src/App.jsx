import { HashRouter, NavLink, Navigate, Route, Routes } from 'react-router-dom';
import { API, DB } from './api/api';
import { AuthProvider, useAuth } from './auth';
import { ToastProvider } from './components/ui';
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
  const { user, logout } = useAuth();
  const allowed = ACCESS[user.rol];
  const rolNombre = DB.roles.find((r) => r.id === user.rol_id)?.nombre;
  const canEditCatalog = ['ADMIN', 'SUPERVISOR', 'ALMACENERO'].includes(user.rol);
  const guard = (key, el) => (allowed.includes(key) ? el : <Navigate to="/dashboard" replace />);

  return (
    <div className="shell">
      <aside className="side">
        <div className="logo"><i>⚡</i> Al Toke</div>
        {MENU.map((g) => {
          const items = g.items.filter(([k]) => allowed.includes(k));
          return items.length ? (
            <div key={g.grp}>
              <div className="grp">{g.grp}</div>
              {items.map(([k, ico, label]) => <NavLink key={k} to={`/${k}`} className={({ isActive }) => (isActive ? 'on' : '')}>{ico} {label}</NavLink>)}
            </div>
          ) : null;
        })}
        <div className="who">
          <b>{user.nombre_completo}</b>{rolNombre}
          <button className="btn sm" onClick={logout}>Cerrar sesión</button>
          <button className="btn sm" style={{ marginTop: 4 }} onClick={() => confirm('¿Restablecer los datos de demostración?') && API.reset()}>Reset demo</button>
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
    </div>
  );
}

function Gate() {
  const { user } = useAuth();
  return user ? <Shell /> : <Login />;
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <HashRouter><Gate /></HashRouter>
      </AuthProvider>
    </ToastProvider>
  );
}
