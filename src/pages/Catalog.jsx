import { useEffect, useMemo, useRef, useState } from 'react';
import {
  MessageCircle,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Check,
  Maximize2,
  X,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { buildWhatsAppLink } from '../config/siteConfig';
import '../styles/Catalog.css';

const CATEGORY_FILTERS = [
  { key: 'all', label: 'Todos' },
  { key: 'hombre', label: 'Hombre' },
  { key: 'mujer', label: 'Mujer' },
  { key: 'unisex', label: 'Unisex' },
  { key: 'kids', label: 'Niños/as' },
  { key: 'accesorios', label: 'Accesorios' },
];

const KIDS_SUBFILTERS = [
  { key: 'all', label: 'Todos niños/as' },
  { key: 'nino', label: 'Niño' },
  { key: 'nina', label: 'Niña' },
];

const ANGLE_LABELS = {
  front: 'Frente',
  back: 'Atrás',
  left: 'Izquierda',
  right: 'Derecha',
  extra: 'Detalle',
};

const PAGE_SIZE = 10;

function getSortedProductImages(product) {
  const imgs = [...(product.product_images || [])].sort(
    (a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0)
  );
  const frontIndex = imgs.findIndex((img) => img.angle === 'front');
  if (frontIndex > 0) {
    const [front] = imgs.splice(frontIndex, 1);
    imgs.unshift(front);
  }
  return imgs;
}

function getDisplayCategory(product) {
  const catName = product.categories?.name || '';
  if (catName.toLowerCase().includes('accesor')) return 'Accesorios';
  const genderMap = {
    hombre: 'Hombre',
    mujer: 'Mujer',
    nino: 'Niño',
    nina: 'Niña',
    unisex: 'Unisex',
  };
  return genderMap[product.gender] || catName || 'Catálogo';
}

export default function Catalog() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedFilter, setSelectedFilter] = useState('all');
  const [selectedKidGender, setSelectedKidGender] = useState('all'); // 'all' | 'nino' | 'nina'
  const [selectedBrand, setSelectedBrand] = useState('Todas');
  const [currentPage, setCurrentPage] = useState(1);
  const [isBrandMenuOpen, setIsBrandMenuOpen] = useState(false);
  const [activePhotoIndex, setActivePhotoIndex] = useState({});

  // Visor ampliado (lightbox)
  const [lightbox, setLightbox] = useState(null); // { product, images, index }
  const brandDropdownRef = useRef(null);
  const catalogTopRef = useRef(null);

  useEffect(() => {
    let active = true;

    supabase
      .from('products')
      .select(
        `
        *,
        brands ( id, name ),
        categories ( id, name ),
        frame_types ( id, name ),
        product_images ( id, angle, image_url, sort_order )
      `
      )
      .eq('is_active', true)
      .order('created_at', { ascending: false })
      .then(({ data, error: fetchErr }) => {
        if (!active) return;
        if (fetchErr) {
          setError('No se pudo cargar el catálogo en este momento.');
        } else {
          setProducts(data || []);
        }
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const brands = useMemo(() => {
    const unique = Array.from(
      new Set(products.map((p) => p.brands?.name).filter(Boolean))
    ).sort((a, b) => a.localeCompare(b));
    return ['Todas', ...unique];
  }, [products]);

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

  useEffect(() => {
    if (!lightbox) return;

    const handleLightboxKeys = (event) => {
      if (event.key === 'Escape') {
        setLightbox(null);
      } else if (event.key === 'ArrowRight' && lightbox.images.length > 1) {
        setLightbox((prev) => ({
          ...prev,
          index: (prev.index + 1) % prev.images.length,
        }));
      } else if (event.key === 'ArrowLeft' && lightbox.images.length > 1) {
        setLightbox((prev) => ({
          ...prev,
          index: (prev.index - 1 + lightbox.images.length) % lightbox.images.length,
        }));
      }
    };

    window.addEventListener('keydown', handleLightboxKeys);
    return () => window.removeEventListener('keydown', handleLightboxKeys);
  }, [lightbox]);

  const filteredProducts = useMemo(() => {
    return products.filter((item) => {
      const brandName = item.brands?.name || '';
      const catName = (item.categories?.name || '').toLowerCase();

      let matchCategory = true;
      if (selectedFilter === 'accesorios') {
        matchCategory = catName.includes('accesor');
      } else if (selectedFilter === 'kids') {
        if (selectedKidGender === 'all') {
          matchCategory = item.gender === 'nino' || item.gender === 'nina';
        } else {
          matchCategory = item.gender === selectedKidGender;
        }
      } else if (selectedFilter !== 'all') {
        matchCategory = item.gender === selectedFilter;
      }

      const matchBrand =
        selectedBrand === 'Todas' || brandName === selectedBrand;

      return matchCategory && matchBrand;
    });
  }, [products, selectedFilter, selectedKidGender, selectedBrand]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);

  const visibleProducts = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredProducts.slice(start, start + PAGE_SIZE);
  }, [filteredProducts, safePage]);

  const pageNumbers = useMemo(() => {
    return Array.from({ length: totalPages }, (_, idx) => idx + 1);
  }, [totalPages]);

  const handleFilterChange = (filterKey) => {
    setSelectedFilter(filterKey);
    if (filterKey !== 'kids') {
      setSelectedKidGender('all');
    }
    setCurrentPage(1);
  };

  const handleKidSubfilterChange = (subKey) => {
    setSelectedKidGender(subKey);
    setCurrentPage(1);
  };

  const handleBrandChange = (brand) => {
    setSelectedBrand(brand);
    setCurrentPage(1);
    setIsBrandMenuOpen(false);
  };

  const handlePageSelect = (page) => {
    if (page < 1 || page > totalPages || page === safePage) return;
    setCurrentPage(page);
    catalogTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleCyclePhoto = (productId, totalImages, delta) => {
    if (totalImages <= 1) return;
    setActivePhotoIndex((prev) => {
      const current = prev[productId] || 0;
      const next = (current + delta + totalImages) % totalImages;
      return { ...prev, [productId]: next };
    });
  };

  const handleSelectPhoto = (productId, index) => {
    setActivePhotoIndex((prev) => ({ ...prev, [productId]: index }));
  };

  const openLightbox = (product, images, startIndex) => {
    if (!images || images.length === 0) return;
    setLightbox({
      product,
      images,
      index: startIndex,
    });
  };

  const handleLightboxStep = (delta) => {
    setLightbox((prev) => {
      if (!prev || prev.images.length <= 1) return prev;
      const nextIndex =
        (prev.index + delta + prev.images.length) % prev.images.length;
      return { ...prev, index: nextIndex };
    });
  };

  const activeLightboxPhoto =
    lightbox?.images?.[lightbox.index] || null;

  return (
    <section
      ref={catalogTopRef}
      className="catalog-page"
      aria-label="Catálogo de productos"
    >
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
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', minWidth: 0 }}>
            <div
              className="catalog-categories"
              role="tablist"
              aria-label="Categorías"
            >
              {CATEGORY_FILTERS.map((filter) => (
                <button
                  key={filter.key}
                  type="button"
                  role="tab"
                  aria-selected={selectedFilter === filter.key}
                  className={`catalog-pill ${
                    selectedFilter === filter.key ? 'is-active' : ''
                  }`}
                  onClick={() => handleFilterChange(filter.key)}
                >
                  {filter.label}
                </button>
              ))}
            </div>

            {selectedFilter === 'kids' && (
              <div
                className="catalog-categories"
                role="tablist"
                aria-label="Filtrar niños o niñas"
              >
                {KIDS_SUBFILTERS.map((sub) => (
                  <button
                    key={sub.key}
                    type="button"
                    role="tab"
                    aria-selected={selectedKidGender === sub.key}
                    className={`catalog-pill ${
                      selectedKidGender === sub.key ? 'is-active' : ''
                    }`}
                    onClick={() => handleKidSubfilterChange(sub.key)}
                  >
                    {sub.label}
                  </button>
                ))}
              </div>
            )}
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

        {error && (
          <div className="catalog-empty">
            <p>{error}</p>
          </div>
        )}

        {loading ? (
          <div className="catalog-empty">
            <p>Cargando catálogo...</p>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="catalog-empty">
            <p>No hay modelos disponibles con esos filtros.</p>
          </div>
        ) : (
          <>
            <div className="catalog-grid">
              {visibleProducts.map((product) => {
                const brandName = product.brands?.name || 'Hollywood Óptica';
                const frameTypeName = product.frame_types?.name;
                const categoryName = product.categories?.name;
                const frameTypeLabel = frameTypeName
                  ? `Aro: ${frameTypeName}`
                  : categoryName
                    ? `Categoría: ${categoryName}`
                    : 'Modelo disponible';
                const badgeLabel = getDisplayCategory(product);
                const images = getSortedProductImages(product);
                const safeIndex =
                  images.length > 0
                    ? (activePhotoIndex[product.id] || 0) % images.length
                    : 0;
                const currentPhoto = images[safeIndex] || null;
                const hasPrice =
                  product.price !== null && product.price !== undefined;

                const whatsappUrl = buildWhatsAppLink(
                  `Hola, me interesa el modelo "${product.name}" de la marca ${brandName}. ¿Está disponible?`
                );

                return (
                  <article key={product.id} className="product-card">
                    <div className="product-media">
                      {currentPhoto ? (
                        <button
                          type="button"
                          className="product-image-btn"
                          onClick={() => openLightbox(product, images, safeIndex)}
                          aria-label={`Ver foto completa de ${product.name}`}
                        >
                          <img
                            src={currentPhoto.image_url}
                            alt={`${product.name} - ${brandName}`}
                            className="product-image"
                            loading="lazy"
                          />
                        </button>
                      ) : (
                        <div className="product-image" />
                      )}

                      <span className="product-tag">{badgeLabel}</span>

                      {currentPhoto && (
                        <button
                          type="button"
                          className="product-expand-btn"
                          onClick={() => openLightbox(product, images, safeIndex)}
                          aria-label={`Ampliar foto de ${product.name}`}
                        >
                          <Maximize2 size={15} strokeWidth={2} />
                        </button>
                      )}

                      {images.length > 1 && (
                        <>
                          <button
                            type="button"
                            className="product-photo-nav is-prev"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleCyclePhoto(product.id, images.length, -1);
                            }}
                            aria-label={`Foto anterior de ${product.name}`}
                          >
                            <ChevronLeft size={16} strokeWidth={2.2} />
                          </button>

                          <button
                            type="button"
                            className="product-photo-nav is-next"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleCyclePhoto(product.id, images.length, 1);
                            }}
                            aria-label={`Siguiente foto de ${product.name}`}
                          >
                            <ChevronRight size={16} strokeWidth={2.2} />
                          </button>

                          <div
                            className="product-photo-dots"
                            role="group"
                            aria-label={`Ángulos de ${product.name}`}
                          >
                            {images.map((img, idx) => (
                              <button
                                key={img.id || idx}
                                type="button"
                                className={`product-photo-dot ${
                                  idx === safeIndex ? 'is-active' : ''
                                }`}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleSelectPhoto(product.id, idx);
                                }}
                                aria-label={`Ver ángulo ${idx + 1} de ${product.name}`}
                              />
                            ))}
                          </div>
                        </>
                      )}
                    </div>

                    <div className="product-body">
                      <span className="product-brand">{brandName}</span>
                      <h2 className="product-name">{product.name}</h2>
                      <p className="product-meta">{frameTypeLabel}</p>

                      <div className="product-footer">
                        <span className="product-price">
                          {hasPrice ? `$${Number(product.price).toFixed(2)}` : ''}
                        </span>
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

            {totalPages > 1 && (
              <nav
                className="catalog-pagination"
                aria-label="Paginación del catálogo"
              >
                <button
                  type="button"
                  className="catalog-page-step"
                  onClick={() => handlePageSelect(safePage - 1)}
                  disabled={safePage === 1}
                  aria-label="Página anterior"
                >
                  <ChevronLeft size={16} strokeWidth={2.2} />
                </button>

                <div className="catalog-page-numbers">
                  {pageNumbers.map((page) => (
                    <button
                      key={page}
                      type="button"
                      className={`catalog-page-box ${
                        page === safePage ? 'is-active' : ''
                      }`}
                      aria-current={page === safePage ? 'page' : undefined}
                      onClick={() => handlePageSelect(page)}
                    >
                      {page}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  className="catalog-page-step"
                  onClick={() => handlePageSelect(safePage + 1)}
                  disabled={safePage === totalPages}
                  aria-label="Página siguiente"
                >
                  <ChevronRight size={16} strokeWidth={2.2} />
                </button>
              </nav>
            )}
          </>
        )}
      </div>

      {/* Visor completo de imagen */}
      {lightbox && activeLightboxPhoto && (
        <div
          className="catalog-lightbox-overlay"
          role="dialog"
          aria-modal="true"
          onClick={() => setLightbox(null)}
        >
          <div
            className="catalog-lightbox-card"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="catalog-lightbox-header">
              <div>
                <h3 className="catalog-lightbox-title">
                  {lightbox.product.name}
                </h3>
                <span className="catalog-lightbox-angle">
                  {ANGLE_LABELS[activeLightboxPhoto.angle] ||
                    activeLightboxPhoto.angle ||
                    'Vista'}{' '}
                  ({lightbox.index + 1} / {lightbox.images.length})
                </span>
              </div>

              <button
                type="button"
                className="catalog-lightbox-close"
                onClick={() => setLightbox(null)}
                aria-label="Cerrar visor"
              >
                <X size={20} strokeWidth={2} />
              </button>
            </div>

            <div className="catalog-lightbox-stage">
              <img
                src={activeLightboxPhoto.image_url}
                alt={`${lightbox.product.name} - ${
                  ANGLE_LABELS[activeLightboxPhoto.angle] || ''
                }`}
                className="catalog-lightbox-img"
              />

              {lightbox.images.length > 1 && (
                <>
                  <button
                    type="button"
                    className="catalog-lightbox-arrow is-prev"
                    onClick={() => handleLightboxStep(-1)}
                    aria-label="Imagen anterior"
                  >
                    <ChevronLeft size={22} strokeWidth={2.2} />
                  </button>
                  <button
                    type="button"
                    className="catalog-lightbox-arrow is-next"
                    onClick={() => handleLightboxStep(1)}
                    aria-label="Siguiente imagen"
                  >
                    <ChevronRight size={22} strokeWidth={2.2} />
                  </button>
                </>
              )}
            </div>

            {lightbox.images.length > 1 && (
              <div className="catalog-lightbox-thumbs">
                {lightbox.images.map((img, idx) => (
                  <button
                    key={img.id || idx}
                    type="button"
                    className={`catalog-lightbox-thumb ${
                      idx === lightbox.index ? 'is-active' : ''
                    }`}
                    onClick={() =>
                      setLightbox((prev) => ({ ...prev, index: idx }))
                    }
                  >
                    <img src={img.image_url} alt={`Miniatura ${idx + 1}`} />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}