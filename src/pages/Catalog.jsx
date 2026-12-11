import { useEffect, useMemo, useRef, useState } from 'react';
import { MessageCircle, ChevronDown, ChevronUp, Check } from 'lucide-react';
import { buildWhatsAppLink } from '../config/siteConfig';
import '../styles/Catalog.css';

const CATEGORIES = ['Todos', 'Hombre', 'Mujer', 'Niño', 'Niña', 'Accesorios'];
const INITIAL_VISIBLE = 4;

// Respaldo temporal mientras conectamos la tabla de productos en Supabase
const FALLBACK_PRODUCTS = [
  {
    id: 1,
    nombre: 'Aviador Clásico Dorado',
    marca: 'Ray-Ban',
    categoria: 'Hombre',
    tipo_aro: 'Metal',
    precio: 145,
    imagen_url:
      'https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=800&q=80',
  },
  {
    id: 2,
    nombre: 'Cat-Eye Carey Elegante',
    marca: 'Vogue',
    categoria: 'Mujer',
    tipo_aro: 'Acetato',
    precio: 110,
    imagen_url:
      'https://images.unsplash.com/photo-1574258495973-f010dfbb5371?auto=format&fit=crop&w=800&q=80',
  },
  {
    id: 3,
    nombre: 'Deportivo Ligero Matte',
    marca: 'Oakley',
    categoria: 'Hombre',
    tipo_aro: 'TR-90',
    precio: 160,
    imagen_url:
      'https://images.unsplash.com/photo-1572635196237-14b3f281503f?auto=format&fit=crop&w=800&q=80',
  },
  {
    id: 4,
    nombre: 'Aro Redondo Minimalista',
    marca: 'Carrera',
    categoria: 'Mujer',
    tipo_aro: 'Metal',
    precio: 125,
    imagen_url:
      'https://images.unsplash.com/photo-1509695507497-903c140c43b0?auto=format&fit=crop&w=800&q=80',
  },
  {
    id: 5,
    nombre: 'Junior Flexible Azul',
    marca: 'Lacoste',
    categoria: 'Niño',
    tipo_aro: 'Silicona flexible',
    precio: 75,
    imagen_url:
      'https://images.unsplash.com/photo-1591076482161-42ce6da69f67?auto=format&fit=crop&w=800&q=80',
  },
  {
    id: 6,
    nombre: 'Estuche Rígido + Spray Limpiador',
    marca: 'Hollywood Óptica',
    categoria: 'Accesorios',
    tipo_aro: 'Kit de cuidado',
    precio: 18,
    imagen_url:
      'https://images.unsplash.com/photo-1583394838336-acd977736f90?auto=format&fit=crop&w=800&q=80',
  },
];

export default function Catalog() {
  const [selectedCategory, setSelectedCategory] = useState('Todos');
  const [selectedBrand, setSelectedBrand] = useState('Todas');
  const [showAll, setShowAll] = useState(false);
  const [isBrandMenuOpen, setIsBrandMenuOpen] = useState(false);
  const brandDropdownRef = useRef(null);

  const brands = useMemo(() => {
    const unique = Array.from(new Set(FALLBACK_PRODUCTS.map((p) => p.marca)));
    return ['Todas', ...unique];
  }, []);

  useEffect(() => {
    if (!isBrandMenuOpen) return;

    const handleClickOutside = (event) => {
      if (
        brandDropdownRef.current &&
        !brandDropdownRef.current.contains(event.target)
      ) {
        setIsBrandMenuOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsBrandMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isBrandMenuOpen]);

  const filteredProducts = useMemo(() => {
    return FALLBACK_PRODUCTS.filter((item) => {
      const matchCategory =
        selectedCategory === 'Todos' || item.categoria === selectedCategory;
      const matchBrand =
        selectedBrand === 'Todas' || item.marca === selectedBrand;
      return matchCategory && matchBrand;
    });
  }, [selectedCategory, selectedBrand]);

  const visibleProducts = showAll
    ? filteredProducts
    : filteredProducts.slice(0, INITIAL_VISIBLE);

  const hasMore = filteredProducts.length > INITIAL_VISIBLE;

  const handleCategoryChange = (category) => {
    setSelectedCategory(category);
    setShowAll(false);
  };

  const handleBrandChange = (brand) => {
    setSelectedBrand(brand);
    setShowAll(false);
    setIsBrandMenuOpen(false);
  };

  return (
    <section className="catalog-page" aria-label="Catálogo de productos">
      <div className="container">
        <header className="catalog-header">
          <p className="catalog-eyebrow">Colección Hollywood Óptica</p>
          <h1 className="catalog-title">Nuestro Catálogo</h1>
          <p className="catalog-subtitle">
            Explora nuestros aros y accesorios disponibles. Consulta por
            disponibilidad o graduación directamente por WhatsApp.
          </p>
        </header>

        <div className="catalog-controls">
          <div className="catalog-categories" role="tablist" aria-label="Categorías">
            {CATEGORIES.map((category) => (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={selectedCategory === category}
                className={`catalog-pill ${
                  selectedCategory === category ? 'is-active' : ''
                }`}
                onClick={() => handleCategoryChange(category)}
              >
                {category}
              </button>
            ))}
          </div>

          <div className="catalog-brand-filter" ref={brandDropdownRef}>
            <button
              type="button"
              className={`catalog-select-trigger ${
                isBrandMenuOpen ? 'is-open' : ''
              }`}
              aria-haspopup="listbox"
              aria-expanded={isBrandMenuOpen}
              onClick={() => setIsBrandMenuOpen((prev) => !prev)}
            >
              <span>
                {selectedBrand === 'Todas' ? 'Todas las marcas' : selectedBrand}
              </span>
              <ChevronDown
                size={16}
                strokeWidth={2}
                className="catalog-select-chevron"
              />
            </button>

            {isBrandMenuOpen && (
              <ul
                className="catalog-select-menu"
                role="listbox"
                aria-label="Filtrar por marca"
              >
                {brands.map((brand) => {
                  const isSelected = selectedBrand === brand;
                  return (
                    <li key={brand} role="option" aria-selected={isSelected}>
                      <button
                        type="button"
                        className={`catalog-select-option ${
                          isSelected ? 'is-selected' : ''
                        }`}
                        onClick={() => handleBrandChange(brand)}
                      >
                        <span>
                          {brand === 'Todas' ? 'Todas las marcas' : brand}
                        </span>
                        {isSelected && <Check size={15} strokeWidth={2.2} />}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>

        {filteredProducts.length === 0 ? (
          <div className="catalog-empty">
            <p>No hay modelos disponibles con esos filtros.</p>
          </div>
        ) : (
          <>
            <div className="catalog-grid">
              {visibleProducts.map((product) => {
                const whatsappUrl = buildWhatsAppLink(
                  `Hola, me interesa el modelo "${product.nombre}" de la marca ${product.marca}. ¿Está disponible?`
                );

                return (
                  <article key={product.id} className="product-card">
                    <div className="product-media">
                      <img
                        src={product.imagen_url}
                        alt={`${product.nombre} - ${product.marca}`}
                        className="product-image"
                        loading="lazy"
                      />
                      <span className="product-tag">{product.categoria}</span>
                    </div>

                    <div className="product-body">
                      <span className="product-brand">{product.marca}</span>
                      <h2 className="product-name">{product.nombre}</h2>
                      <p className="product-meta">{product.tipo_aro}</p>

                      <div className="product-footer">
                        <span className="product-price">${product.precio}</span>
                        <a
                          href={whatsappUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="product-cta"
                        >
                          <MessageCircle size={15} strokeWidth={2} />
                          <span>Consultar</span>
                        </a>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            {hasMore && (
              <div className="catalog-toggle-wrapper">
                <button
                  type="button"
                  className="catalog-toggle-btn"
                  onClick={() => setShowAll((prev) => !prev)}
                >
                  {showAll ? (
                    <>
                      <span>Ocultar</span>
                      <ChevronUp size={18} strokeWidth={2} />
                    </>
                  ) : (
                    <>
                      <span>Ver más</span>
                      <ChevronDown size={18} strokeWidth={2} />
                    </>
                  )}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}