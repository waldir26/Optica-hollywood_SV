import { useEffect, useState } from 'react';
import { Clock, MapPin, MessageCircle, Phone, X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { buildWhatsAppLink } from '../config/siteConfig';
import '../styles/Location.css';

const LOCATION_DATA = {
  address: '5ta calle poniente y 9a Av. sur #602 Bo. La Merced San Miguel , 503',
  phoneDisplay: '+503 6311-4047',
  mapsEmbedUrl:
    'https://www.google.com/maps/embed?pb=!1m14!1m12!1m3!1d265.0996479901938!2d-88.18271182613303!3d13.478073136993311!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!5e1!3m2!1ses-419!2ssv!4v1796960083508!5m2!1ses-419!2ssv',
};

const DEFAULT_HOURS = [
  { id: 'mon-fri', label: 'Lunes a Viernes', value: '8:30 a.m. – 5:30 p.m.' },
  { id: 'day-6', label: 'Sábado', value: 'Cerrado' },
  { id: 'day-0', label: 'Domingo', value: 'Cerrado' },
];

const DAY_INDEX_MAP = {
  0: 0,
  7: 0,
  domingo: 0,
  sun: 0,
  sunday: 0,
  1: 1,
  lunes: 1,
  mon: 1,
  monday: 1,
  2: 2,
  martes: 2,
  tue: 2,
  tuesday: 2,
  3: 3,
  miércoles: 3,
  miercoles: 3,
  wed: 3,
  wednesday: 3,
  4: 4,
  jueves: 4,
  thu: 4,
  thursday: 4,
  5: 5,
  viernes: 5,
  fri: 5,
  friday: 5,
  6: 6,
  sábado: 6,
  sabado: 6,
  sat: 6,
  saturday: 6,
};

const DAY_NAMES = {
  0: 'Domingo',
  1: 'Lunes',
  2: 'Martes',
  3: 'Miércoles',
  4: 'Jueves',
  5: 'Viernes',
  6: 'Sábado',
};

const WEEKDAYS_ORDER = [1, 2, 3, 4, 5];

function resolveDayIndex(row) {
  const raw =
    row.day_of_week ?? row.day_name ?? row.day ?? row.dia ?? null;
  if (raw === null || raw === undefined) return null;
  if (typeof raw === 'number' && DAY_INDEX_MAP[raw] !== undefined) {
    return DAY_INDEX_MAP[raw];
  }
  const key = String(raw).trim().toLowerCase();
  return DAY_INDEX_MAP[key] ?? null;
}

function formatTime12h(timeStr) {
  if (!timeStr) return '';
  const [hStr, mStr] = String(timeStr).split(':');
  const hours = Number(hStr);
  const minutes = Number(mStr || 0);
  if (Number.isNaN(hours)) return String(timeStr);
  const period = hours >= 12 ? 'p.m.' : 'a.m.';
  const h12 = hours % 12 === 0 ? 12 : hours % 12;
  const mm = String(minutes).padStart(2, '0');
  return `${h12}:${mm} ${period}`;
}

function formatHourValue(row) {
  const isClosed =
    row.is_closed === true ||
    row.is_open === false ||
    String(row.status || '').toLowerCase() === 'closed' ||
    String(row.open_time || '').toLowerCase() === 'cerrado';

  if (isClosed) return 'Cerrado';

  const openVal = row.open_time || row.opens_at || row.start_time || '';
  const closeVal = row.close_time || row.closes_at || row.end_time || '';

  if (openVal && closeVal) {
    return `${formatTime12h(openVal)} – ${formatTime12h(closeVal)}`;
  }

  return row.hours_text || row.horario || 'Consultar';
}

function groupBusinessHours(rows) {
  if (!rows || rows.length === 0) return DEFAULT_HOURS;

  const byDay = {};
  for (const row of rows) {
    const idx = resolveDayIndex(row);
    if (idx !== null) {
      byDay[idx] = formatHourValue(row);
    }
  }

  const items = [];
  const presentWeekdays = WEEKDAYS_ORDER.filter((d) => byDay[d] !== undefined);

  let i = 0;
  while (i < presentWeekdays.length) {
    const startDay = presentWeekdays[i];
    const value = byDay[startDay];

    if (value === 'Cerrado') {
      items.push({
        id: `day-${startDay}`,
        label: DAY_NAMES[startDay],
        value,
      });
      i += 1;
      continue;
    }

    let endIdx = i;
    while (
      endIdx + 1 < presentWeekdays.length &&
      WEEKDAYS_ORDER.indexOf(presentWeekdays[endIdx + 1]) ===
        WEEKDAYS_ORDER.indexOf(presentWeekdays[endIdx]) + 1 &&
      byDay[presentWeekdays[endIdx + 1]] === value
    ) {
      endIdx += 1;
    }

    const endDay = presentWeekdays[endIdx];
    const label =
      startDay === endDay
        ? DAY_NAMES[startDay]
        : `${DAY_NAMES[startDay]} a ${DAY_NAMES[endDay]}`;

    items.push({
      id: `range-${startDay}-${endDay}`,
      label,
      value,
    });

    i = endIdx + 1;
  }

  if (byDay[6] !== undefined) {
    items.push({ id: 'day-6', label: 'Sábado', value: byDay[6] });
  }

  if (byDay[0] !== undefined) {
    items.push({ id: 'day-0', label: 'Domingo', value: byDay[0] });
  }

  return items.length > 0 ? items : DEFAULT_HOURS;
}

function normalizeMediaItem(item) {
  const rawType = String(item.type || item.tipo || item.media_type || '')
    .toLowerCase()
    .trim();
  const url = item.url || item.media_url || item.image_url || '';
  const isVideo =
    rawType === 'video' ||
    rawType.startsWith('video/') ||
    /\.(mp4|webm|ogg|mov)(\?|$)/i.test(url);

  return {
    id: item.id,
    tipo: isVideo ? 'video' : 'imagen',
    titulo: item.title || item.titulo || item.caption || '',
    url,
  };
}

export default function Location() {
  const [hoursList, setHoursList] = useState(DEFAULT_HOURS);
  const [gallery, setGallery] = useState([]);
  const [loadingMedia, setLoadingMedia] = useState(true);
  const [mediaError, setMediaError] = useState('');
  const [selectedImage, setSelectedImage] = useState(null);

  const whatsappLink = buildWhatsAppLink(
    'Hola, me gustaría recibir indicaciones para llegar a Hollywood Óptica.'
  );

  useEffect(() => {
    let active = true;

    supabase
      .from('business_hours')
      .select('*')
      .then(({ data }) => {
        if (!active) return;
        if (data && data.length > 0) {
          setHoursList(groupBusinessHours(data));
        }
      });

    supabase
      .from('local_media')
      .select('*')
      .eq('is_active', true)
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: false })
      .then(({ data, error: fetchErr }) => {
        if (!active) return;
        if (fetchErr) {
          setMediaError('No se pudo cargar la galería del local.');
        } else {
          const validItems = (data || [])
            .map(normalizeMediaItem)
            .filter((item) => Boolean(item.url));
          setGallery(validItems);
        }
        setLoadingMedia(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedImage) return;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setSelectedImage(null);
    };

    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [selectedImage]);

  return (
    <section className="location-page" aria-label="Ubicación y horarios">
      <div className="container">
        <header className="location-header">
          <p className="location-eyebrow">Visítanos</p>
          <h1 className="location-title">Nuestro Local</h1>
          <p className="location-subtitle">
            Ven a probarte nuestros aros, recibir asesoría personalizada y
            realizar tu examen visual en un ambiente cómodo.
          </p>
        </header>

        <div className="location-grid">
          <div className="location-card">
            <div className="location-item">
              <div className="location-icon-box">
                <MapPin size={20} strokeWidth={1.9} />
              </div>
              <div className="location-item-content">
                <h2 className="location-item-title">Dirección</h2>
                <p className="location-item-text">{LOCATION_DATA.address}</p>
              </div>
            </div>

            <div className="location-item">
              <div className="location-icon-box">
                <Clock size={20} strokeWidth={1.9} />
              </div>
              <div className="location-item-content">
                <h2 className="location-item-title">Horarios de atención</h2>
                <ul className="location-hours-list">
                  {hoursList.map((item) => (
                    <li key={item.id}>
                      <strong>{item.label}:</strong> {item.value}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="location-item">
              <div className="location-icon-box">
                <Phone size={20} strokeWidth={1.9} />
              </div>
              <div className="location-item-content">
                <h2 className="location-item-title">Contacto directo</h2>
                <p className="location-item-text">{LOCATION_DATA.phoneDisplay}</p>
              </div>
            </div>

            <div className="location-actions">
              <a
                href={whatsappLink}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-primary"
              >
                <MessageCircle size={17} strokeWidth={2} />
                <span>Escribir por WhatsApp</span>
              </a>
            </div>
          </div>

          <div className="location-map-wrapper">
            <iframe
              title="Ubicación de Hollywood Óptica en Google Maps"
              src={LOCATION_DATA.mapsEmbedUrl}
              className="location-map"
              loading="lazy"
              referrerPolicy="strict-origin-when-cross-origin"
              allowFullScreen
            />
          </div>
        </div>

        <div className="location-gallery-section">
          <div className="location-gallery-header">
            <p className="location-eyebrow">Galería</p>
            <h2 className="location-gallery-title">
              Conoce nuestras instalaciones
            </h2>
          </div>

          {mediaError ? (
            <div className="location-empty">
              <p>{mediaError}</p>
            </div>
          ) : loadingMedia ? (
            <div className="location-empty">
              <p>Cargando galería del local...</p>
            </div>
          ) : gallery.length === 0 ? (
            <div className="location-empty">
              <p>Aún no hay fotos o videos publicados del local.</p>
            </div>
          ) : (
            <div className="location-gallery-grid">
              {gallery.map((item) => (
                <figure key={item.id} className="gallery-card">
                  <div className="gallery-media">
                    {item.tipo === 'video' ? (
                      <video
                        src={item.url}
                        controls
                        playsInline
                        preload="metadata"
                        className="gallery-video"
                      />
                    ) : (
                      <button
                        type="button"
                        className="gallery-image-btn"
                        onClick={() => setSelectedImage(item)}
                        aria-label={`Ampliar imagen: ${item.titulo}`}
                      >
                        <img
                          src={item.url}
                          alt={item.titulo}
                          className="gallery-image"
                          loading="lazy"
                        />
                      </button>
                    )}
                  </div>
                  {item.titulo && (
                    <figcaption className="gallery-caption">
                      {item.titulo}
                    </figcaption>
                  )}
                </figure>
              ))}
            </div>
          )}
        </div>
      </div>

      {selectedImage && (
        <div
          className="lightbox-overlay"
          role="dialog"
          aria-modal="true"
          aria-label={selectedImage.titulo || 'Vista previa de imagen'}
          onClick={() => setSelectedImage(null)}
        >
          <button
            type="button"
            className="lightbox-close"
            onClick={() => setSelectedImage(null)}
            aria-label="Cerrar imagen"
          >
            <X size={24} strokeWidth={2.2} />
          </button>

          <div
            className="lightbox-content"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={selectedImage.url}
              alt={selectedImage.titulo}
              className="lightbox-image"
            />
            {selectedImage.titulo && (
              <p className="lightbox-caption">{selectedImage.titulo}</p>
            )}
          </div>
        </div>
      )}
    </section>
  );
}