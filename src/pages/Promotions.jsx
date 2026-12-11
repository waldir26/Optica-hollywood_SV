import { CalendarClock, MessageCircle } from 'lucide-react';
import { buildWhatsAppLink } from '../config/siteConfig';
import '../styles/Promotions.css';

// Respaldo temporal mientras conectamos la tabla `promociones` en Supabase
const FALLBACK_PROMOTIONS = [
  {
    id: 1,
    titulo: 'Examen visual gratis en la compra de tus lentes',
    descripcion:
      'Al elegir tu aro completo con graduación, la evaluación optométrica profesional va por nuestra cuenta.',
    etiqueta: 'Beneficio',
    vigencia: 'Válido todo el mes',
    imagen_url:
      'https://images.unsplash.com/photo-1574258495973-f010dfbb5371?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 2,
    titulo: '20% de descuento en tu segundo par',
    descripcion:
      'Combina tus lentes de uso diario con un par solar o de descanso con filtro de luz azul y ahorra en el segundo.',
    etiqueta: '20% OFF',
    vigencia: 'Aplica en modelos seleccionados',
    imagen_url:
      'https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=900&q=80',
  },
];

export default function Promotions() {
  return (
    <section className="promotions-page" aria-label="Promociones vigentes">
      <div className="container">
        <header className="promotions-header">
          <p className="promotions-eyebrow">Ofertas especiales</p>
          <h1 className="promotions-title">Promociones Vigentes</h1>
          <p className="promotions-subtitle">
            Aprovecha nuestros beneficios activos en aros, lentes graduados y
            exámenes visuales.
          </p>
        </header>

        {FALLBACK_PROMOTIONS.length === 0 ? (
          <div className="promotions-empty">
            <p>Por el momento no hay promociones activas. Vuelve pronto.</p>
          </div>
        ) : (
          <div className="promotions-grid">
            {FALLBACK_PROMOTIONS.map((promo) => {
              const whatsappUrl = buildWhatsAppLink(
                `Hola, me gustaría consultar sobre la promoción: "${promo.titulo}".`
              );

              return (
                <article key={promo.id} className="promo-card">
                  <div className="promo-media">
                    <img
                      src={promo.imagen_url}
                      alt={promo.titulo}
                      className="promo-image"
                      loading="lazy"
                    />
                    {promo.etiqueta && (
                      <span className="promo-badge">{promo.etiqueta}</span>
                    )}
                  </div>

                  <div className="promo-body">
                    <h2 className="promo-title">{promo.titulo}</h2>
                    <p className="promo-description">{promo.descripcion}</p>

                    {promo.vigencia && (
                      <p className="promo-validity">
                        <CalendarClock
                          size={15}
                          strokeWidth={1.9}
                          className="promo-validity-icon"
                        />
                        <span>{promo.vigencia}</span>
                      </p>
                    )}

                    <div className="promo-footer">
                      <a
                        href={whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="promo-cta"
                      >
                        <MessageCircle size={17} strokeWidth={2} />
                        <span>Aprovechar promoción</span>
                      </a>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}