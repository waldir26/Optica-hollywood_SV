import { NavLink } from 'react-router-dom';
import { Home, Glasses, Tag, Stethoscope, MapPin } from 'lucide-react';
import '../styles/MobileDock.css';

const dockItems = [
  { to: '/', label: 'Inicio', icon: Home },
  { to: '/catalogo', label: 'Catálogo', icon: Glasses },
  { to: '/promociones', label: 'Promos', icon: Tag },
  { to: '/optometrista', label: 'Experto', icon: Stethoscope },
  { to: '/local', label: 'Local', icon: MapPin },
];

export default function MobileDock() {
  return (
    <nav className="mobile-dock-wrapper" aria-label="Navegación móvil">
      <div className="mobile-dock">
        {dockItems.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `mobile-dock-item ${isActive ? 'is-active' : ''}`
            }
          >
            {({ isActive }) => (
              <>
                <Icon size={20} strokeWidth={isActive ? 2.2 : 1.8} />
                <span>{label}</span>
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}