import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Calendar,
  ExternalLink,
  Glasses,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  Stethoscope,
  Tag,
  Tags,
  Wallet,
  X,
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
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = async () => {
    await signOut();
    navigate('/admin/login', { replace: true });
  };

  return (
    <div className="admin-shell">
      <div
        className={`admin-backdrop ${menuOpen ? 'is-open' : ''}`}
        onClick={() => setMenuOpen(false)}
      />

      <aside className={`admin-sidebar ${menuOpen ? 'is-open' : ''}`}>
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
                onClick={() => setMenuOpen(false)}
              >
                <Icon size={18} strokeWidth={1.9} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="admin-sidebar-footer">
          <Link
            to="/"
            className="admin-nav-link"
            onClick={() => setMenuOpen(false)}
          >
            <ExternalLink size={17} strokeWidth={1.9} />
            <span>Ver sitio web</span>
          </Link>

          <button
            type="button"
            className="admin-logout-btn"
            onClick={handleLogout}
          >
            <LogOut size={17} strokeWidth={1.9} />
            <span>Cerrar sesión</span>
          </button>
        </div>
      </aside>

      <div className="admin-main">
        <header className="admin-topbar">
          <span className="admin-brand-title">Hollywood Óptica</span>
          <button
            type="button"
            className="admin-menu-btn"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label={menuOpen ? 'Cerrar menú' : 'Abrir menú'}
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </header>

        <main className="admin-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}