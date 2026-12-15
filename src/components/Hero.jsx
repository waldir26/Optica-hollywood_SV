import { Link } from 'react-router-dom';
import { ArrowRight, CalendarCheck } from 'lucide-react';
import { buildWhatsAppLink } from '../config/siteConfig';
import '../styles/Hero.css';

export default function Hero() {
  const citaLink = buildWhatsAppLink(
    'Hola, me gustaría agendar un examen visual en Hollywood Óptica.'
  );

  return (
    <section className="hero" aria-label="Presentación de Hollywood Óptica">
      <div className="container hero-grid">
        <div className="hero-content">
          <h1 className="hero-title">
            Llevarse una experiencia diferente,{' '}
            <span className="hero-title-accent">lucir diferente</span>
          </h1>

          <p className="hero-description">
            Y la mayor confianza que puedes tener en la calidad de nuestro
            trabajo es algo que debe ser una obligación cuando uno tiene un
            propósito distinto a los demás. Conoce nuestros aros, consulta con
            nuestro optometrista y visita nuestro local.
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
        </div>

        <div className="hero-visual">
          <div className="hero-glow" aria-hidden="true" />
          <div className="hero-frame">
            <img
              src="/hero.png"
              alt="Aros y lentes de diseño en Hollywood Óptica"
              className="hero-image"
              loading="eager"
            />
          </div>
        </div>
      </div>
    </section>
  );
}