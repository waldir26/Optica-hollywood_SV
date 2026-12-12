import { useEffect, useState } from 'react';
import { CalendarClock, Maximize2, MessageCircle, X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { buildWhatsAppLink } from '../config/siteConfig';
import '../styles/Promotions.css';

function getBadgeLabel(promo) {
  const raw =
    promo.badge ??
    promo.badge_text ??
    promo.discount_label ??
    promo.discount_text ??
    promo.discount ??
    promo.tag ??
    promo.etiqueta ??
    promo.descuento ??
    null;

  if (raw === null || raw === undefined) return null;
  const text = String(raw).trim();
  if (!text) return null;
  if (typeof raw === 'number' || /^\d+(\.\d+)?$/.test(text)) {
    return `${text}% OFF`;
  }
  return text;
}

function formatValidity(promo) {
  if (promo.valid_until) {
    return `Válido hasta ${promo.valid_until}`;
  }
  return promo.validity || promo.vigencia || null;
}

export default function Promotions() {
  const [promotions, setPromotions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedPromo, setSelectedPromo] = useState(null);

  useEffect(() => {
    let active = true;

    supabase
      .from('promotions')
      .select('*')
      .eq('is_active', true)
      .order('created_at', { ascending: false })
      .then(({ data, error: fetchErr }) => {
        if (!active) return;
        if (fetchErr) {
          setError('No se pudieron cargar las promociones en este momento.');
        } else {
          setPromotions(data || []);
        }
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedPromo) return;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setSelectedPromo(null);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedPromo]);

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

        {error && (
          <div className="promotions-empty">
            <p>{error}</p>
          </div>
        )}

        {loading ? (
          <div className="promotions-empty">
            <p>Cargando promociones...</p>
          </div>
        ) : promotions.length === 0 ? (
          <div className="promotions-empty">
            <p>Por el momento no hay promociones activas. Vuelve pronto.</p>
          </div>
        ) : (
          <div className="promotions-grid">
            {promotions.map((promo) => {
              const title = promo.title || promo.titulo || 'Promoción';
              const description =
                promo.description || promo.descripcion || '';
              const badge = getBadgeLabel(promo);
              const validity = formatValidity(promo);
              const imageUrl = promo.image_url || promo.imagen_url || null;

              const whatsappUrl = buildWhatsAppLink(
                `Hola, me gustaría consultar sobre la promoción: "${title}".`
              );

              return (
                <article key={promo.id} className="promo-card">
                  <div className="promo-media">
                    {imageUrl ? (
                      <>
                        <button
                          type="button"
                          className="promo-image-btn"
                          onClick={() =>
                            setSelectedPromo({ title, badge, validity, imageUrl })
                          }
                          aria-label={`Ver imagen completa de ${title}`}
                        >
                          <img
                            src={imageUrl}
                            alt={title}
                            className="promo-image"
                            loading="lazy"
                          />
                        </button>
                        <button
                          type="button"
                          className="promo-expand-btn"
                          onClick={() =>
                            setSelectedPromo({ title, badge, validity, imageUrl })
                          }
                          aria-label={`Ampliar promoción ${title}`}
                        >
                          <Maximize2 size={15} strokeWidth={2} />
                        </button>
                      </>
                    ) : (
                      <div className="promo-image" />
                    )}

                    {badge && <span className="promo-badge">{badge}</span>}
                  </div>

                  <div className="promo-body">
                    <h2 className="promo-title">{title}</h2>
                    {description && (
                      <p className="promo-description">{description}</p>
                    )}

                    {validity && (
                      <p className="promo-validity">
                        <CalendarClock
                          size={15}
                          strokeWidth={1.9}
                          className="promo-validity-icon"
                        />
                        <span>{validity}</span>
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

      {selectedPromo && (
        <div
          className="promo-lightbox-overlay"
          role="dialog"
          aria-modal="true"
          onClick={() => setSelectedPromo(null)}
        >
          <div
            className="promo-lightbox-card"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="promo-lightbox-header">
              <div>
                <h3 className="promo-lightbox-title">{selectedPromo.title}</h3>
                {selectedPromo.badge && (
                  <span className="promo-lightbox-tag">
                    {selectedPromo.badge}
                  </span>
                )}
              </div>

              <button
                type="button"
                className="promo-lightbox-close"
                onClick={() => setSelectedPromo(null)}
                aria-label="Cerrar imagen"
              >
                <X size={20} strokeWidth={2} />
              </button>
            </div>

            <div className="promo-lightbox-stage">
              <img
                src={selectedPromo.imageUrl}
                alt={selectedPromo.title}
                className="promo-lightbox-img"
              />
            </div>

            {selectedPromo.validity && (
              <p className="promo-validity">
                <CalendarClock
                  size={15}
                  strokeWidth={1.9}
                  className="promo-validity-icon"
                />
                <span>{selectedPromo.validity}</span>
              </p>
            )}
          </div>
        </div>
      )}
    </section>
  );
}