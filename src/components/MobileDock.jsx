import { useState } from 'react';
import { Home, Glasses, Tag, Stethoscope, MapPin } from 'lucide-react';
import '../styles/MobileDock.css';

const dockItems = [
  { id: 'inicio', label: 'Inicio', href: '#inicio', icon: Home },
  { id: 'catalogo', label: 'Catálogo', href: '#catalogo', icon: Glasses },
  { id: 'promociones', label: 'Promos', href: '#promociones', icon: Tag },
  { id: 'optometrista', label: 'Experto', href: '#optometrista', icon: Stethoscope },
  { id: 'local', label: 'Local', href: '#local', icon: MapPin },
];

export default function MobileDock() {
  const [activeId, setActiveId] = useState('inicio');

  return (
    <nav className="mobile-dock-wrapper" aria-label="Navegación móvil">
      <div className="mobile-dock">
        {dockItems.map(({ id, label, href, icon: Icon }) => (
          <a
            key={id}
            href={href}
            onClick={() => setActiveId(id)}
            className={`mobile-dock-item ${activeId === id ? 'is-active' : ''}`}
            aria-current={activeId === id ? 'page' : undefined}
          >
            <Icon size={20} strokeWidth={activeId === id ? 2.2 : 1.8} />
            <span>{label}</span>
          </a>
        ))}
      </div>
    </nav>
  );
}