import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import '../styles/BrandCarousel.css';

export default function BrandCarousel() {
  const [brands, setBrands] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    supabase
      .from('brands')
      .select('*')
      .eq('show_in_carousel', true)
      .order('name', { ascending: true })
      .then(({ data, error }) => {
        if (!active) return;

        if (!error && data) {
          const uniqueMap = new Map();

          data
            .filter((b) => b.is_active !== false && b.activa !== false)
            .forEach((b) => {
              const nombre = String(b.name || b.nombre || '').trim();
              const logo_url = b.logo_url || b.logo || null;
              if (!nombre && !logo_url) return;

              const key = nombre.toLowerCase();
              const existing = uniqueMap.get(key);

              // Si ya existe, la reemplazamos solo si la nueva sí trae logo
              if (!existing || (!existing.logo_url && logo_url)) {
                uniqueMap.set(key, {
                  id: b.id,
                  nombre,
                  logo_url,
                });
              }
            });

          setBrands(Array.from(uniqueMap.values()));
        }

        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  if (loading || brands.length === 0) return null;

  const shouldAnimate = brands.length >= 4;
  const displayItems = shouldAnimate ? [...brands, ...brands] : brands;

  return (
    <section className="brands-section" aria-label="Marcas disponibles">
      <div className="container">
        <div className="brands-header">
          <p className="brands-eyebrow">Catálogo en tienda</p>
          <h2 className="brands-title">Algunas de las marcas que manejamos</h2>
          <p className="brands-note">
            Y muchas más disponibles en nuestro local.
          </p>
        </div>

        <div className="brands-marquee">
          <div className={`brands-track ${shouldAnimate ? '' : 'is-static'}`}>
            {displayItems.map((brand, index) => (
              <div key={`${brand.id}-${index}`} className="brand-card" title={brand.nombre}>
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