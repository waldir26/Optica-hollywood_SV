import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Calendar,
  ExternalLink,
  Glasses,
  LayoutDashboard,
  LogOut,
  MapPin,
  Stethoscope,
  Tag,
  Tags,
  Wallet,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import '../../styles/Admin.css';

const NAV_ITEMS = [
  { to: '/admin', label: 'Resumen', icon: LayoutDashboard, end: true },
  { to: '/admin/productos', label: 'Productos', icon: Glasses },
  { to: '/admin/catalogos', label: 'Marcas y Tipos', icon: Tags },
  { to: '/admin/promociones', label: 'Promociones', icon: Tag },
  { to: '/admin/citas', label: 'Citas', icon: Calendar },
  { to: '/admin/optometrista', label: 'Optometrista', icon: Stethoscope },
  { to: '/admin/local', label: 'Local y Horarios', icon: MapPin },
  { to: '/admin/finanzas', label: 'Finanzas', icon: Wallet },
];

export default function AdminLayout() {
  const { signOut } = useAuth();
  const navigate = useNavigate();
  const [signingOut, setSigningOut] = useState(false);

  const handleLogout = async () => {
    if (signingOut) return;
    setSigningOut(true);
    await signOut();
    navigate('/admin/login', { replace: true });
  };

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <div className="admin-brand">
          <span className="admin-brand-title">Hollywood Óptica</span>
          <span className="admin-brand-sub">Administración</span>
        </div>

        <nav className="admin-nav" aria-label="Navegación de administración">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `admin-nav-link ${isActive ? 'active' : ''}`
                }
              >
                <Icon size={18} strokeWidth={1.9} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="admin-sidebar-footer">
          <Link to="/" className="admin-nav-link">
            <ExternalLink size={17} strokeWidth={1.9} />
            <span>Ver sitio web</span>
          </Link>

          <button
            type="button"
            className="admin-logout-btn"
            onClick={handleLogout}
            disabled={signingOut}
          >
            <LogOut size={17} strokeWidth={1.9} />
            <span>{signingOut ? 'Saliendo...' : 'Cerrar sesión'}</span>
          </button>
        </div>
      </aside>

      <div className="admin-main">
        <header className="admin-app-header">
          <div className="admin-app-brand">
            <span className="admin-app-title">Hollywood Óptica</span>
            <span className="admin-app-pill">Admin</span>
          </div>

          <div className="admin-app-header-actions">
            <Link to="/" className="admin-app-action-link">
              <ExternalLink size={14} strokeWidth={2} />
              <span>Web</span>
            </Link>
            <button
              type="button"
              className="admin-app-action-btn"
              onClick={handleLogout}
              disabled={signingOut}
              aria-label="Cerrar sesión"
              title="Cerrar sesión"
            >
              <LogOut size={14} strokeWidth={2} />
            </button>
          </div>
        </header>

        <main className="admin-content">
          <Outlet />
        </main>

        <nav className="admin-mobile-dock" aria-label="Secciones del panel">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `admin-dock-item ${isActive ? 'is-active' : ''}`
                }
              >
                <Icon size={16} strokeWidth={2} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>
    </div>
  );
}