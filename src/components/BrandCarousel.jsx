import { useEffect, useState } from 'react';
import '../styles/BrandCarousel.css';

// Respaldo temporal mientras se cargan las marcas reales desde Supabase
const FALLBACK_BRANDS = [
  { id: 'ray-ban', nombre: 'Ray-Ban', logo_url: null },
  { id: 'oakley', nombre: 'Oakley', logo_url: null },
  { id: 'vogue', nombre: 'Vogue', logo_url: null },
  { id: 'carrera', nombre: 'Carrera', logo_url: null },
  { id: 'lacoste', nombre: 'Lacoste', logo_url: null },
  { id: 'hugo-boss', nombre: 'Hugo Boss', logo_url: null },
  { id: 'guess', nombre: 'Guess', logo_url: null },
];

export default function BrandCarousel() {
  const [brands, setBrands] = useState(FALLBACK_BRANDS);

  useEffect(() => {
    // Aquí conectaremos la consulta a Supabase (tabla `marcas`)
    // Ejemplo:
    // const { data } = await supabase.from('marcas').select('id, nombre, logo_url').eq('activa', true);
    // if (data?.length) setBrands(data);
    setBrands(FALLBACK_BRANDS);
  }, []);

  // Duplicamos la lista para lograr el bucle infinito sin cortes
  const marqueeItems = [...brands, ...brands];

  return (
    <section className="brands-section" aria-label="Marcas disponibles">
      <div className="container">
        <div className="brands-header">
          <p className="brands-eyebrow">Selección exclusiva</p>
          <h2 className="brands-title">Marcas que manejamos</h2>
        </div>

        <div className="brands-marquee">
          <div className="brands-track">
            {marqueeItems.map((brand, index) => (
              <div
                key={`${brand.id}-${index}`}
                className="brand-card"
              >
                {brand.logo_url ? (
                  <img
                    src={brand.logo_url}
                    alt={brand.nombre}
                    className="brand-logo"
                    loading="lazy"
                  />
                ) : (
                  <span className="brand-name">{brand.nombre}</span>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}