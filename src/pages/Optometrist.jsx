import { useEffect, useState } from 'react';
import {
  Award,
  CalendarCheck,
  CheckCircle2,
  Eye,
  Glasses,
  ShieldCheck,
  Stethoscope,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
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

const DEFAULT_CREDENTIALS = [
  'Atención certificada',
  'Exámenes para niños y adultos',
  'Adaptación de lentes de contacto',
  'Garantía de adaptación',
];

function parseCredentials(profile) {
  const raw =
    profile?.credentials ??
    profile?.highlights ??
    profile?.specialties ??
    profile?.certifications ??
    null;

  if (Array.isArray(raw) && raw.length > 0) {
    return raw.map((item) => String(item).trim()).filter(Boolean);
  }

  if (typeof raw === 'string' && raw.trim()) {
    const items = raw
      .split(/\r?\n|,|;/)
      .map((item) => item.trim())
      .filter(Boolean);
    if (items.length > 0) return items;
  }

  return DEFAULT_CREDENTIALS;
}

export default function Optometrist() {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    supabase
      .from('optometrists')
      .select('*')
      .eq('is_active', true)
      .order('created_at', { ascending: false })
      .limit(1)
      .then(({ data, error: fetchErr }) => {
        if (!active) return;
        if (fetchErr) {
          setError('No se pudo cargar la información del optometrista.');
        } else {
          setProfile(data?.[0] || null);
        }
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const name =
    profile?.name ||
    profile?.full_name ||
    profile?.nombre ||
    'Lic. Especialista en Salud Visual';

  const roleLabel =
    profile?.role ||
    profile?.specialty ||
    profile?.title ||
    'Especialista en Optometría';

  const bio =
    profile?.bio ||
    profile?.description ||
    profile?.descripcion ||
    'En Hollywood Óptica cada evaluación se realiza con calma, equipo calibrado y explicación clara de tus resultados. Nuestro objetivo es que salgas con una graduación cómoda, precisa y con la confianza de estar cuidando tu vista en manos profesionales.';

  const photoUrl =
    profile?.photo_url ||
    profile?.image_url ||
    profile?.avatar_url ||
    profile?.imagen_url ||
    null;

  const credentials = parseCredentials(profile);

  const citaLink = buildWhatsAppLink(
    `Hola, me gustaría agendar un examen visual con ${name} en Hollywood Óptica.`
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

        {error && (
          <div className="optometrist-empty">
            <p>{error}</p>
          </div>
        )}

        {loading ? (
          <div className="optometrist-empty">
            <p>Cargando perfil del especialista...</p>
          </div>
        ) : (
          <div className="optometrist-profile">
            <div className="optometrist-photo-frame">
              {photoUrl ? (
                <img
                  src={photoUrl}
                  alt={name}
                  className="optometrist-photo"
                  loading="lazy"
                />
              ) : (
                <div className="optometrist-photo optometrist-photo-placeholder">
                  <Stethoscope size={36} strokeWidth={1.7} />
                </div>
              )}
            </div>

            <div className="optometrist-info">
              <span className="optometrist-role-badge">
                <Stethoscope size={15} strokeWidth={2} />
                <span>{roleLabel}</span>
              </span>

              <h2 className="optometrist-name">{name}</h2>

              <p className="optometrist-bio">{bio}</p>

              <div className="optometrist-credentials">
                {credentials.map((item, index) => {
                  const Icon = index === 0 ? Award : CheckCircle2;
                  return (
                    <div key={`${item}-${index}`} className="credential-item">
                      <Icon
                        size={18}
                        strokeWidth={1.9}
                        className="credential-icon"
                      />
                      <span>{item}</span>
                    </div>
                  );
                })}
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
        )}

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