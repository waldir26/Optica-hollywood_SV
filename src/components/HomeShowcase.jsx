import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, MapPin, Star, Tag } from 'lucide-react';
import { supabase } from '../lib/supabase';
import '../styles/HomeShowcase.css';

const REVIEWS = [
  {
    id: 1,
    name: 'Carlos M.',
    tag: 'Examen visual + Aros',
    rating: 5,
    comment:
      'Excelente atención en Bo. La Merced. Me ayudaron a elegir unos aros súper cómodos y la graduación quedó perfecta.',
  },
  {
    id: 2,
    name: 'Andrea R.',
    tag: 'Lentes graduados',
    rating: 5,
    comment:
      'Tienen estilos modernos que no se ven en cualquier óptica. El trato del optometrista fue súper claro y profesional.',
  },
  {
    id: 3,
    name: 'José Luis G.',
    tag: 'Aros de marca',
    rating: 5,
    comment:
      'Buen precio, entrega puntual y mucha variedad en marcas originales. 100% recomendados en San Miguel.',
  },
  {
    id: 4,
    name: 'Sofía H.',
    tag: 'Lentes antirreflejo',
    rating: 5,
    comment:
      'Paso horas frente a la computadora y los lentes con filtro que me recomendaron me cambiaron el día por completo.',
  },
];

function isVideoUrl(url) {
  if (!url) return false;
  return /\.(mp4|webm|mov|ogg)(\?|$)/i.test(url);
}

function getPromoImageCandidate(promo) {
  if (!promo) return null;
  const directCandidates = [
    promo.poster_url,
    promo.thumbnail_url,
    promo.banner_url,
    promo.imagen_url,
    promo.image_url,
  ].filter(Boolean);

  return directCandidates.find((url) => !isVideoUrl(url)) || null;
}

function getTodayStatus(rows) {
  if (!rows || rows.length === 0) return null;
  const now = new Date();
  const todayRow = rows.find((r) => Number(r.day_of_week) === now.getDay());
  if (!todayRow) return null;

  const isClosed =
    todayRow.is_closed === true ||
    todayRow.is_open === false ||
    String(todayRow.status || '').toLowerCase() === 'closed';

  if (isClosed) return { openNow: false, label: 'Cerrado hoy' };

  const openStr = todayRow.open_time || todayRow.opens_at || '';
  const closeStr = todayRow.close_time || todayRow.closes_at || '';
  if (!openStr || !closeStr) return { openNow: true, label: 'Abierto hoy' };

  const [oh, om] = openStr.split(':').map(Number);
  const [ch, cm] = closeStr.split(':').map(Number);
  const nowMins = now.getHours() * 60 + now.getMinutes();
  const openNow = nowMins >= oh * 60 + (om || 0) && nowMins < ch * 60 + (cm || 0);

  return { openNow, label: openNow ? 'Abierto ahora' : 'Cerrado ahora' };
}

function getFirstImage(product) {
  if (product.image_url) return product.image_url;
  if (product.cover_url) return product.cover_url;
  if (Array.isArray(product.product_images) && product.product_images.length > 0) {
    const sorted = [...product.product_images].sort(
      (a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0)
    );
    return sorted[0]?.image_url || sorted[0]?.url || null;
  }
  return null;
}

export default function HomeShowcase() {
  const [products, setProducts] = useState([]);
  const [activePromo, setActivePromo] = useState(null);
  const [matchedPromoImg, setMatchedPromoImg] = useState(null);
  const [storeStatus, setStoreStatus] = useState(null);
  const [localPhoto, setLocalPhoto] = useState(null);

  useEffect(() => {
    let active = true;

    // 1. Productos recientes + su primera imagen desde product_images
    supabase
      .from('products')
      .select('*, product_images(image_url, sort_order)')
      .order('created_at', { ascending: false })
      .limit(4)
      .then(({ data }) => {
        if (!active || !data) return;
        const list = data
          .filter((p) => p.is_active !== false)
          .map((p) => ({
            id: p.id,
            name: p.name || p.title || 'Aro Hollywood',
            price: p.price,
            image: getFirstImage(p),
          }));
        setProducts(list);
      });

    // 2. Promoción activa + vinculación con imagen de la misma promoción si existe
    supabase
      .from('promotions')
      .select('*')
      .eq('is_active', true)
      .order('created_at', { ascending: false })
      .limit(10)
      .then(({ data }) => {
        if (!active || !data?.length) return;
        const primary = data[0];
        setActivePromo(primary);

        const ownImg = getPromoImageCandidate(primary);
        if (ownImg) {
          setMatchedPromoImg(ownImg);
          return;
        }

        const primaryTitle = String(primary.title || primary.name || '')
          .trim()
          .toLowerCase();
        const primaryDiscount = String(primary.discount_text || '')
          .trim()
          .toLowerCase();

        const siblingWithImg = data.slice(1).find((item) => {
          const candidateImg = getPromoImageCandidate(item);
          if (!candidateImg) return false;
          const sameTitle =
            primaryTitle &&
            String(item.title || item.name || '').trim().toLowerCase() ===
              primaryTitle;
          const sameDiscount =
            primaryDiscount &&
            String(item.discount_text || '').trim().toLowerCase() ===
              primaryDiscount;
          return sameTitle || sameDiscount;
        });

        setMatchedPromoImg(
          siblingWithImg ? getPromoImageCandidate(siblingWithImg) : null
        );
      });

    // 3. Estado en vivo
    supabase
      .from('business_hours')
      .select('*')
      .then(({ data }) => {
        if (!active || !data) return;
        setStoreStatus(getTodayStatus(data));
      });

    // 4. Foto del local (siempre toma la primera imagen subida)
    supabase
      .from('local_media')
      .select('*')
      .order('created_at', { ascending: true })
      .limit(10)
      .then(({ data }) => {
        if (!active || !data) return;
        const img = data.find((m) => {
          if (m.is_active === false || m.activo === false) return false;
          const url = m.url || m.media_url || m.image_url || '';
          const type = String(m.type || m.media_type || '').toLowerCase();
          return url && !type.includes('video') && !/\.(mp4|webm|mov)(\?|$)/i.test(url);
        });
        if (img) setLocalPhoto(img.url || img.media_url || img.image_url);
      });

    return () => {
      active = false;
    };
  }, []);

  const rawPromoMedia =
    activePromo?.image_url || activePromo?.banner_url || activePromo?.media_url || null;
  const promoIsOnlyVideo = Boolean(
    !matchedPromoImg && rawPromoMedia && isVideoUrl(rawPromoMedia)
  );
  const promoImg = matchedPromoImg;

  const promoBadge =
    activePromo?.discount_text ||
    activePromo?.badge_text ||
    activePromo?.badge ||
    null;

  const promoSummary =
    activePromo?.description ||
    (activePromo?.end_date
      ? `Vigente hasta ${activePromo.end_date}.`
      : 'Beneficio disponible en Óptica Hollywood.');

  const promoCardClass = promoImg
    ? 'visual-bento-card has-bg'
    : promoIsOnlyVideo
      ? 'visual-bento-card is-video-promo-bg'
      : 'visual-bento-card is-gold-bg';

  return (
    <div className="home-showcase">
      {/* 1. Vitrina visual de productos */}
      {products.length > 0 && (
        <section className="showcase-section">
          <div className="container">
            <div className="showcase-head">
              <h2 className="showcase-title">Recién llegados</h2>
              <Link to="/catalogo" className="showcase-link">
                <span>Ver todos</span>
                <ArrowUpRight size={17} />
              </Link>
            </div>

            <div className="visual-products-grid">
              {products.map((item) => (
                <Link key={item.id} to="/catalogo" className="visual-product-card">
                  {item.image ? (
                    <img src={item.image} alt={item.name} loading="lazy" />
                  ) : (
                    <div className="visual-product-fallback">{item.name}</div>
                  )}
                  <div className="visual-product-overlay">
                    <span className="visual-product-name">{item.name}</span>
                    <span className="visual-product-price">
                      {item.price ? `$${Number(item.price).toFixed(2)}` : 'Ver más'}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 2. Bento visual: Promoción + Local */}
      <section className="showcase-section">
        <div className="container">
          <div className="visual-bento-grid">
            <Link
              to={activePromo ? '/promociones' : '/optometrista'}
              className={promoCardClass}
              style={promoImg ? { backgroundImage: `url(${promoImg})` } : undefined}
            >
              {promoImg && <div className="visual-bento-scrim" />}
              <div className="visual-bento-top">
                <span className="visual-bento-pill">
                  <Tag size={13} />
                  {activePromo ? promoBadge || 'Promoción' : 'Examen visual'}
                </span>
                <span className="visual-bento-arrow">
                  <ArrowUpRight size={18} />
                </span>
              </div>
              <div className="visual-bento-bottom">
                <h3>
                  {activePromo
                    ? activePromo.title || activePromo.name
                    : 'Cuida tu vista con nosotros'}
                </h3>
                {promoIsOnlyVideo && (
                  <p className="visual-bento-summary">{promoSummary}</p>
                )}
              </div>
            </Link>

            <Link
              to="/local"
              className={`visual-bento-card ${localPhoto ? 'has-bg' : 'is-dark-bg'}`}
              style={localPhoto ? { backgroundImage: `url(${localPhoto})` } : undefined}
            >
              <div className="visual-bento-scrim" />
              <div className="visual-bento-top">
                {storeStatus ? (
                  <span
                    className={`visual-bento-pill ${
                      storeStatus.openNow ? 'is-open' : 'is-closed'
                    }`}
                  >
                    <span className="live-dot" />
                    {storeStatus.label}
                  </span>
                ) : (
                  <span className="visual-bento-pill">
                    <MapPin size={13} />
                    San Miguel
                  </span>
                )}
                <span className="visual-bento-arrow">
                  <ArrowUpRight size={18} />
                </span>
              </div>
              <div className="visual-bento-bottom">
                <h3>Nuestro local · Bo. La Merced</h3>
              </div>
            </Link>
          </div>
        </div>
      </section>

      {/* 3. 4 Recomendaciones con 5 estrellas */}
      <section className="showcase-section">
        <div className="container">
          <div className="showcase-head">
            <div>
              <p className="reviews-eyebrow">Clientes felices</p>
              <h2 className="showcase-title">Lo que dicen de nosotros</h2>
            </div>
            <div className="reviews-summary-pill">
              <Star size={15} fill="currentColor" />
              <span>5.0 · Recomendado</span>
            </div>
          </div>

          <div className="reviews-grid">
            {REVIEWS.map((rev) => (
              <article key={rev.id} className="review-card">
                <div className="review-stars" aria-label={`${rev.rating} de 5 estrellas`}>
                  {Array.from({ length: rev.rating }).map((_, idx) => (
                    <Star key={idx} size={15} fill="currentColor" />
                  ))}
                </div>
                <p className="review-comment">“{rev.comment}”</p>
                <div className="review-footer">
                  <strong className="review-name">{rev.name}</strong>
                  <span className="review-tag">{rev.tag}</span>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Redes sociales centradas, sin contenedor y solo con íconos en color oficial */}
      <section className="showcase-section showcase-section-last">
        <div className="container">
          <div className="social-centered">
            <span className="social-eyebrow">Conecta con nosotros</span>
            <h2 className="social-title">Síguenos en redes sociales</h2>

            <div className="social-links-row" aria-label="Redes sociales de Óptica Hollywood">
              <a
                href="https://www.instagram.com/opticahollywoodsv/"
                target="_blank"
                rel="noopener noreferrer"
                className="social-icon-btn is-instagram"
                aria-label="Instagram"
                title="Instagram"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="social-svg"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.1"
                >
                  <rect x="3" y="3" width="18" height="18" rx="5" />
                  <circle cx="12" cy="12" r="4" />
                  <circle cx="17.5" cy="6.5" r="1.2" fill="currentColor" stroke="none" />
                </svg>
              </a>

              <a
                href="https://www.facebook.com/opticahollywoodsv"
                target="_blank"
                rel="noopener noreferrer"
                className="social-icon-btn is-facebook"
                aria-label="Facebook"
                title="Facebook"
              >
                <svg viewBox="0 0 24 24" className="social-svg" fill="currentColor">
                  <path d="M13.5 22v-8.2h2.8l.4-3.2h-3.2V8.5c0-.9.3-1.6 1.6-1.6h1.7V4c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3v2.4H8v3.2h2.7V22h2.8z" />
                </svg>
              </a>

              <a
                href="https://www.tiktok.com/@optica.hollywood.s?lang=es-419"
                target="_blank"
                rel="noopener noreferrer"
                className="social-icon-btn is-tiktok"
                aria-label="TikTok"
                title="TikTok"
              >
                <svg viewBox="0 0 24 24" className="social-svg" fill="currentColor">
                  <path d="M19.6 6.2a4.8 4.8 0 0 1-3.1-4.1h-3.2v13.4a2.9 2.9 0 1 1-2-2.8V9.4a6.1 6.1 0 1 0 5.2 6V8.6a8 8 0 0 0 4.7 1.5V6.9c-.6 0-1.1-.3-1.6-.7z" />
                </svg>
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}