import { useEffect, useState } from 'react';
import { Clock, MapPin, MessageCircle, Phone, X } from 'lucide-react';
import { buildWhatsAppLink } from '../config/siteConfig';
import '../styles/Location.css';

const LOCATION_DATA = {
  address: 'Dirección principal de Hollywood Óptica, El Salvador',
  reference: 'Punto de referencia cercano para llegar fácilmente.',
  phoneDisplay: '+503 0000-0000',
  mapsEmbedUrl:
    'https://www.google.com/maps/embed?pb=!1m14!1m12!1m3!1d265.0996479901938!2d-88.18271182613303!3d13.478073136993311!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!5e1!3m2!1ses-419!2ssv!4v1796960083508!5m2!1ses-419!2ssv',
};

// Respaldo temporal mientras conectamos la galería del local con Supabase
const FALLBACK_GALLERY = [
  {
    id: 1,
    tipo: 'imagen',
    titulo: 'Área de exhibición de aros',
    url: 'https://images.unsplash.com/photo-1556740749-887f6717d7e4?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 2,
    tipo: 'imagen',
    titulo: 'Sala de examen visual',
    url: 'https://images.unsplash.com/photo-1579684385127-1ef15d508118?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 3,
    tipo: 'imagen',
    titulo: 'Atención personalizada',
    url: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=900&q=80',
  },
];

export default function Location() {
  const [selectedImage, setSelectedImage] = useState(null);

  const whatsappLink = buildWhatsAppLink(
    'Hola, me gustaría recibir indicaciones para llegar a Hollywood Óptica.'
  );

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
                <p className="location-item-text">{LOCATION_DATA.reference}</p>
              </div>
            </div>

            <div className="location-item">
              <div className="location-icon-box">
                <Clock size={20} strokeWidth={1.9} />
              </div>
              <div className="location-item-content">
                <h2 className="location-item-title">Horarios de atención</h2>
                <ul className="location-hours-list">
                  <li>
                    <strong>Lunes a Viernes:</strong> 8:30 a.m. – 5:30 p.m.
                  </li>
                  <li>
                    <strong>Sábados:</strong> 8:30 a.m. – 1:00 p.m.
                  </li>
                  <li>
                    <strong>Domingos:</strong> Cerrado
                  </li>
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

        {FALLBACK_GALLERY.length > 0 && (
          <div className="location-gallery-section">
            <div className="location-gallery-header">
              <p className="location-eyebrow">Galería</p>
              <h2 className="location-gallery-title">
                Conoce nuestras instalaciones
              </h2>
            </div>

            <div className="location-gallery-grid">
              {FALLBACK_GALLERY.map((item) => (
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
          </div>
        )}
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