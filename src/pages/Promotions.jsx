import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CalendarClock,
  Maximize2,
  MessageCircle,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { buildWhatsAppLink } from '../config/siteConfig';
import '../styles/Promotions.css';

function isVideoUrl(url) {
  if (!url) return false;
  return /\.(mp4|webm|mov|ogg)(\?|$)/i.test(url);
}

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

function buildPromoCards(promotions) {
  const cards = [];

  for (const promo of promotions) {
    const rawImage = promo.image_url || promo.imagen_url || null;
    const imageUrl = rawImage && !isVideoUrl(rawImage) ? rawImage : null;
    const videoUrl =
      promo.video_url ||
      (rawImage && isVideoUrl(rawImage) ? rawImage : null) ||
      (promo.media_url && isVideoUrl(promo.media_url) ? promo.media_url : null);

    if (imageUrl && videoUrl) {
      // Tarjeta 1: imagen arriba
      cards.push({
        cardKey: `${promo.id}-image`,
        sourceId: promo.id,
        promo,
        mediaUrl: imageUrl,
        isVideo: false,
      });
      // Tarjeta 2: video abajo en su propia tarjeta independiente
      cards.push({
        cardKey: `${promo.id}-video`,
        sourceId: promo.id,
        promo,
        mediaUrl: videoUrl,
        isVideo: true,
      });
    } else if (videoUrl) {
      cards.push({
        cardKey: `${promo.id}-video`,
        sourceId: promo.id,
        promo,
        mediaUrl: videoUrl,
        isVideo: true,
      });
    } else {
      cards.push({
        cardKey: `${promo.id}-image`,
        sourceId: promo.id,
        promo,
        mediaUrl: imageUrl,
        isVideo: false,
      });
    }
  }

  return cards;
}

function PromoCard({ item, isExpandedHere, onExpand }) {
  const [muted, setMuted] = useState(true);
  const videoRef = useRef(null);

  const { promo, mediaUrl, isVideo, cardKey } = item;
  const title = promo.title || promo.titulo || 'Promoción';
  const description = promo.description || promo.descripcion || '';
  const badge = getBadgeLabel(promo);
  const validity = formatValidity(promo);

  const whatsappUrl = buildWhatsAppLink(
    `Hola, me gustaría consultar sobre la promoción: "${title}".`
  );

  // Evita que suene el video de esta tarjeta mientras está abierto en el visor ampliado
  useEffect(() => {
    const videoEl = videoRef.current;
    if (!isVideo || !videoEl) return;

    if (isExpandedHere) {
      videoEl.muted = true;
      videoEl.pause();
    } else {
      videoEl.muted = muted;
      videoEl.play?.().catch(() => {});
    }
  }, [isExpandedHere, isVideo, muted]);

  const handleExpand = (e) => {
    e?.preventDefault?.();
    if (!mediaUrl) return;

    const currentTime =
      isVideo && videoRef.current ? videoRef.current.currentTime || 0 : 0;

    onExpand({
      cardKey,
      title,
      badge,
      validity,
      mediaUrl,
      isVideo,
      muted,
      currentTime,
    });
  };

  const toggleMute = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setMuted((prev) => !prev);
  };

  return (
    <article className="promo-card">
      <div className="promo-media">
        {mediaUrl ? (
          <>
            <button
              type="button"
              className="promo-image-btn"
              onClick={handleExpand}
              aria-label={`Ampliar promoción ${title}`}
            >
              {isVideo ? (
                <video
                  ref={videoRef}
                  src={`${mediaUrl}#t=0.001`}
                  className="promo-image"
                  autoPlay
                  loop
                  muted={isExpandedHere ? true : muted}
                  playsInline
                  preload="metadata"
                  disablePictureInPicture
                  controlsList="nodownload noplaybackrate"
                  onContextMenu={(e) => e.preventDefault()}
                />
              ) : (
                <img
                  src={mediaUrl}
                  alt={title}
                  className="promo-image"
                  loading="lazy"
                />
              )}
            </button>

            <button
              type="button"
              className="promo-expand-btn"
              onClick={handleExpand}
              aria-label={`Ampliar promoción ${title}`}
            >
              <Maximize2 size={15} strokeWidth={2} />
            </button>

            {isVideo && (
              <button
                type="button"
                className="promo-sound-btn"
                onClick={toggleMute}
                aria-label={muted ? 'Activar sonido' : 'Silenciar video'}
                title={muted ? 'Activar sonido' : 'Silenciar'}
              >
                {muted ? (
                  <VolumeX size={16} strokeWidth={2} />
                ) : (
                  <Volume2 size={16} strokeWidth={2} />
                )}
              </button>
            )}
          </>
        ) : (
          <div className="promo-image" />
        )}

        {badge && <span className="promo-badge">{badge}</span>}
      </div>

      <div className="promo-body">
        <h2 className="promo-title">{title}</h2>
        {description && <p className="promo-description">{description}</p>}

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
}

export default function Promotions() {
  const [promotions, setPromotions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedPromo, setSelectedPromo] = useState(null);
  const [modalMuted, setModalMuted] = useState(true);
  const modalVideoRef = useRef(null);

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

  const cards = useMemo(() => buildPromoCards(promotions), [promotions]);

  const handleOpenPromo = (promoData) => {
    setModalMuted(Boolean(promoData.muted));
    setSelectedPromo(promoData);
  };

  const handleClosePromo = () => {
    if (modalVideoRef.current) {
      modalVideoRef.current.muted = true;
      modalVideoRef.current.pause();
    }
    setSelectedPromo(null);
  };

  useEffect(() => {
    if (!selectedPromo) return;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        handleClosePromo();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedPromo]);

  const syncModalVideoTime = () => {
    const videoEl = modalVideoRef.current;
    if (!videoEl || typeof selectedPromo?.currentTime !== 'number') return;
    if (
      selectedPromo.currentTime > 0 &&
      Math.abs(videoEl.currentTime - selectedPromo.currentTime) > 0.25
    ) {
      videoEl.currentTime = selectedPromo.currentTime;
    }
    videoEl.muted = modalMuted;
    videoEl.play?.().catch(() => {});
  };

  return (
    <section className="promotions-page" aria-label="Promociones vigentes">
      <div className="container">
        <header className="promotions-header">
          <p className="promotions-eyebrow">Ofertas especiales</p>
          <h1 className="promotions-title">Promociones Vigentes</h1>
          <p className="promotions-subtitle">
            Aprovecha nuestros beneficios activos.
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
        ) : cards.length === 0 ? (
          <div className="promotions-empty">
            <p>Por el momento no hay promociones activas. Vuelve pronto.</p>
          </div>
        ) : (
          <div className="promotions-grid">
            {cards.map((item) => (
              <PromoCard
                key={item.cardKey}
                item={item}
                isExpandedHere={
                  Boolean(selectedPromo?.isVideo) &&
                  selectedPromo?.cardKey === item.cardKey
                }
                onExpand={handleOpenPromo}
              />
            ))}
          </div>
        )}
      </div>

      {selectedPromo && selectedPromo.isVideo && (
        <div
          className="promo-fullscreen-overlay"
          role="dialog"
          aria-modal="true"
          onClick={handleClosePromo}
        >
          <div
            className="promo-fullscreen-stage"
            onClick={(e) => e.stopPropagation()}
          >
            <video
              ref={modalVideoRef}
              src={selectedPromo.mediaUrl}
              className="promo-fullscreen-video"
              autoPlay
              loop
              muted={modalMuted}
              playsInline
              onLoadedMetadata={syncModalVideoTime}
              onCanPlay={syncModalVideoTime}
              disablePictureInPicture
              controlsList="nodownload noplaybackrate noremoteplayback"
              onContextMenu={(e) => e.preventDefault()}
            />

            <button
              type="button"
              className="promo-fullscreen-close"
              onClick={handleClosePromo}
              aria-label="Cerrar video"
            >
              <X size={22} strokeWidth={2} />
            </button>

            <button
              type="button"
              className="promo-sound-btn"
              onClick={() => setModalMuted((prev) => !prev)}
              aria-label={modalMuted ? 'Activar sonido' : 'Silenciar video'}
              title={modalMuted ? 'Activar sonido' : 'Silenciar'}
            >
              {modalMuted ? (
                <VolumeX size={18} strokeWidth={2} />
              ) : (
                <Volume2 size={18} strokeWidth={2} />
              )}
            </button>
          </div>
        </div>
      )}

      {selectedPromo && !selectedPromo.isVideo && (
        <div
          className="promo-lightbox-overlay"
          role="dialog"
          aria-modal="true"
          onClick={handleClosePromo}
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
                onClick={handleClosePromo}
                aria-label="Cerrar imagen"
              >
                <X size={20} strokeWidth={2} />
              </button>
            </div>

            <div className="promo-lightbox-stage">
              <img
                src={selectedPromo.mediaUrl}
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