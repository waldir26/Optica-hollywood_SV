import { Sun, Moon, CalendarCheck } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { siteConfig, buildWhatsAppLink } from '../config/siteConfig';
import '../styles/Navbar.css';

const navItems = [
  { label: 'Inicio', href: '#inicio' },
  { label: 'Catálogo', href: '#catalogo' },
  { label: 'Promociones', href: '#promociones' },
  { label: 'Optometrista', href: '#optometrista' },
  { label: 'Local', href: '#local' },
];

export default function Navbar() {
  const { theme, toggleTheme } = useTheme();

  const citaLink = buildWhatsAppLink(
    'Hola, me gustaría agendar una cita en Hollywood Óptica.'
  );

  return (
    <header className="navbar-wrapper">
      <div className="navbar">
        <a href="#inicio" className="navbar-brand" aria-label={siteConfig.brandName}>
          <img
            src={siteConfig.logoUrl}
            alt={siteConfig.brandName}
            className="navbar-logo"
          />
          <span className="navbar-title">{siteConfig.brandName}</span>
        </a>

        <nav aria-label="Navegación principal">
          <ul className="navbar-links">
            {navItems.map((item) => (
              <li key={item.href}>
                <a href={item.href} className="navbar-link">
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="navbar-actions">
          <button
            type="button"
            onClick={toggleTheme}
            className="theme-toggle"
            aria-label={theme === 'light' ? 'Activar modo oscuro' : 'Activar modo claro'}
            title={theme === 'light' ? 'Modo oscuro' : 'Modo claro'}
          >
            {theme === 'light' ? <Moon size={19} strokeWidth={1.8} /> : <Sun size={19} strokeWidth={1.8} />}
          </button>

          <a
            href={citaLink}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-primary navbar-cta"
          >
            <CalendarCheck size={17} strokeWidth={2} />
            <span>Agendar cita</span>
          </a>
        </div>
      </div>
    </header>
  );
}