import { Link } from 'react-router-dom';
import { ArrowRight, CalendarCheck, Eye, Glasses, ShieldCheck, Sparkles } from 'lucide-react';
import { buildWhatsAppLink } from '../config/siteConfig';
import '../styles/Hero.css';

export default function Hero() {
  const citaLink = buildWhatsAppLink(
    'Hola, me gustaría agendar un examen visual en Hollywood Óptica.'
  );

  return (
    <section className="hero" aria-label="Presentación">
      <div className="container hero-grid">
        <div className="hero-content">
          <span className="hero-badge">
            <Sparkles size={15} strokeWidth={2} />
            <span>Salud visual y estilo</span>
          </span>

          <h1 className="hero-title">
            Tu mirada merece un marco{' '}
            <span className="hero-title-accent">a su altura</span>
          </h1>

          <p className="hero-description">
            Descubre aros seleccionados para hombre, mujer y niños, accesorios
            esenciales y atención optométrica profesional en un solo lugar.
          </p>

          <div className="hero-actions">
            <Link to="/catalogo" className="btn btn-primary">
              <span>Explorar catálogo</span>
              <ArrowRight size={18} strokeWidth={2} />
            </Link>

            <a
              href={citaLink}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-outline"
            >
              <CalendarCheck size={18} strokeWidth={1.9} />
              <span>Agendar cita</span>
            </a>
          </div>

          <div className="hero-highlights">
            <div className="hero-highlight-item">
              <Glasses size={17} strokeWidth={1.9} className="hero-highlight-icon" />
              <span>Aros multimarca</span>
            </div>
            <div className="hero-highlight-item">
              <ShieldCheck size={17} strokeWidth={1.9} className="hero-highlight-icon" />
              <span>Asesoría optométrica</span>
            </div>
          </div>
        </div>

        <div className="hero-visual">
          <div className="hero-glow" aria-hidden="true" />
          <div className="hero-frame">
            <img
              src="https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=900&q=85"
              alt="Lentes de diseño en Hollywood Óptica"
              className="hero-image"
              loading="eager"
            />
          </div>
          <div className="hero-floating-pill">
            <span className="hero-floating-icon" aria-hidden="true">
              <Eye size={17} strokeWidth={2} />
            </span>
            <span>Examen visual profesional</span>
          </div>
        </div>
      </div>
    </section>
  );
}