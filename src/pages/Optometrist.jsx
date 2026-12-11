import {
  Award,
  CalendarCheck,
  CheckCircle2,
  Eye,
  Glasses,
  ShieldCheck,
  Stethoscope,
} from 'lucide-react';
import { buildWhatsAppLink } from '../config/siteConfig';
import '../styles/Optometrist.css';

const SERVICES = [
  {
    icon: Eye,
    title: 'Examen visual computarizado',
    description:
      'Medición precisa de tu agudeza visual para detectar miopía, astigmatismo, hipermetropía o presbicia.',
  },
  {
    icon: Glasses,
    title: 'Asesoría de lentes y aros',
    description:
      'Te orientamos sobre el tipo de lente (antirreflejo, filtro azul, fotocromático) y el aro ideal según tu rostro y graduación.',
  },
  {
    icon: ShieldCheck,
    title: 'Seguimiento y control visual',
    description:
      'Evaluación periódica para niños, jóvenes y adultos con recomendaciones claras para cuidar tu salud ocular.',
  },
];

export default function Optometrist() {
  const citaLink = buildWhatsAppLink(
    'Hola, me gustaría agendar un examen visual con el optometrista en Hollywood Óptica.'
  );

  return (
    <section className="optometrist-page" aria-label="Atención optométrica">
      <div className="container">
        <header className="optometrist-header">
          <p className="optometrist-eyebrow">Salud visual profesional</p>
          <h1 className="optometrist-title">Nuestro Optometrista</h1>
          <p className="optometrist-subtitle">
            Atención personalizada y diagnóstico preciso para que tus lentes se
            adapten exactamente a lo que tu vista necesita.
          </p>
        </header>

        <div className="optometrist-profile">
          <div className="optometrist-photo-frame">
            <img
              src="https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?auto=format&fit=crop&w=800&q=80"
              alt="Especialista en optometría de Hollywood Óptica"
              className="optometrist-photo"
              loading="lazy"
            />
          </div>

          <div className="optometrist-info">
            <span className="optometrist-role-badge">
              <Stethoscope size={15} strokeWidth={2} />
              <span>Especialista en Optometría</span>
            </span>

            <h2 className="optometrist-name">Lic. Especialista en Salud Visual</h2>

            <p className="optometrist-bio">
              En Hollywood Óptica cada evaluación se realiza con calma, equipo
              calibrado y explicación clara de tus resultados. Nuestro objetivo
              es que salgas con una graduación cómoda, precisa y con la
              confianza de estar cuidando tu vista en manos profesionales.
            </p>

            <div className="optometrist-credentials">
              <div className="credential-item">
                <Award size={18} strokeWidth={1.9} className="credential-icon" />
                <span>Atención certificada</span>
              </div>
              <div className="credential-item">
                <CheckCircle2 size={18} strokeWidth={1.9} className="credential-icon" />
                <span>Exámenes para niños y adultos</span>
              </div>
              <div className="credential-item">
                <CheckCircle2 size={18} strokeWidth={1.9} className="credential-icon" />
                <span>Adaptación de lentes de contacto</span>
              </div>
              <div className="credential-item">
                <CheckCircle2 size={18} strokeWidth={1.9} className="credential-icon" />
                <span>Garantía de adaptación</span>
              </div>
            </div>

            <a
              href={citaLink}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary optometrist-cta"
            >
              <CalendarCheck size={18} strokeWidth={2} />
              <span>Agendar examen visual</span>
            </a>
          </div>
        </div>

        <h2 className="services-section-title">¿Qué incluye tu consulta?</h2>
        <div className="services-grid">
          {SERVICES.map((service) => {
            const Icon = service.icon;
            return (
              <article key={service.title} className="service-card">
                <div className="service-icon-box">
                  <Icon size={22} strokeWidth={1.9} />
                </div>
                <h3 className="service-title">{service.title}</h3>
                <p className="service-desc">{service.description}</p>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}