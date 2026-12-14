import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Eye,
  Glasses,
  ImagePlus,
  Pencil,
  Plus,
  Sparkles,
  Tags,
  Trash2,
  X,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { deleteMediaByUrl, uploadMedia } from '../../lib/storage';
import AdminCatalogs from './AdminCatalogs';

const FILTER_TABS = [
  { key: 'all', label: 'Todos' },
  { key: 'hombre', label: 'Hombre' },
  { key: 'mujer', label: 'Mujer' },
  { key: 'nino', label: 'Niño' },
  { key: 'nina', label: 'Niña' },
  { key: 'unisex', label: 'Unisex' },
  { key: 'accesorios', label: 'Accesorios' },
];

const GENDER_OPTIONS = [
  { value: 'hombre', label: 'Hombre' },
  { value: 'mujer', label: 'Mujer' },
  { value: 'nino', label: 'Niño' },
  { value: 'nina', label: 'Niña' },
  { value: 'unisex', label: 'Unisex' },
  { value: 'na', label: 'No aplica' },
];

const ANGLE_OPTIONS = [
  { value: 'front', label: 'Frente' },
  { value: 'back', label: 'Atrás' },
  { value: 'left', label: 'Izquierda' },
  { value: 'right', label: 'Derecha' },
  { value: 'extra', label: 'Detalle / Extra' },
];

const INITIAL_FORM = {
  name: '',
  description: '',
  price: '',
  brand_id: '',
  category_id: '',
  frame_type_id: '',
  gender: 'unisex',
  is_active: true,
  is_featured: false,
};

const PAGE_SIZE = 10;

function normalizeProducts(productsData) {
  return (productsData || []).map((prod) => ({
    ...prod,
    product_images: [...(prod.product_images || [])].sort(
      (a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0)
    ),
  }));
}

export default function AdminProducts() {
  const [activeSubTab, setActiveSubTab] = useState('products'); // 'products' | 'catalogs'

  const [products, setProducts] = useState([]);
  const [brands, setBrands] = useState([]);
  const [categories, setCategories] = useState([]);
  const [frameTypes, setFrameTypes] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filtro por género / accesorios y paginación
  const [selectedFilter, setSelectedFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const sectionTopRef = useRef(null);

  // Modal de crear / editar
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);

  // Selector personalizado de Marca con búsqueda
  const [brandDropdownOpen, setBrandDropdownOpen] = useState(false);
  const [brandSearch, setBrandSearch] = useState('');
  const brandFieldRef = useRef(null);

  // Imágenes existentes (al editar) y nuevas por subir
  const [existingImages, setExistingImages] = useState([]);
  const [imagesToDelete, setImagesToDelete] = useState([]);
  const [newImages, setNewImages] = useState([]);
  const [saving, setSaving] = useState(false);

  // Modal de confirmación para eliminar producto
  const [productToDelete, setProductToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadCatalogsAndProducts = useCallback(async () => {
    setLoading(true);
    setError('');

    const [
      { data: brandsData, error: brandsErr },
      { data: categoriesData, error: categoriesErr },
      { data: frameTypesData, error: frameTypesErr },
      { data: productsData, error: productsErr },
    ] = await Promise.all([
      supabase.from('brands').select('id, name').order('name'),
      supabase.from('categories').select('id, name').order('name'),
      supabase.from('frame_types').select('id, name').order('name'),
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
        .order('created_at', { ascending: false }),
    ]);

    if (brandsErr || categoriesErr || frameTypesErr || productsErr) {
      setError('No se pudieron cargar los productos o catálogos.');
    } else {
      setBrands(brandsData || []);
      setCategories(categoriesData || []);
      setFrameTypes(frameTypesData || []);
      setProducts(normalizeProducts(productsData));
    }

    setLoading(false);
  }, []);

  const closeModal = useCallback(() => {
    if (saving) return;
    newImages.forEach((img) => {
      if (img.preview) URL.revokeObjectURL(img.preview);
    });
    setBrandDropdownOpen(false);
    setBrandSearch('');
    setModalOpen(false);
    setEditingProduct(null);
    setForm(INITIAL_FORM);
    setExistingImages([]);
    setImagesToDelete([]);
    setNewImages([]);
  }, [saving, newImages]);

  useEffect(() => {
    let cancelled = false;

    Promise.all([
      supabase.from('brands').select('id, name').order('name'),
      supabase.from('categories').select('id, name').order('name'),
      supabase.from('frame_types').select('id, name').order('name'),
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
        .order('created_at', { ascending: false }),
    ]).then(
      ([
        { data: brandsData, error: brandsErr },
        { data: categoriesData, error: categoriesErr },
        { data: frameTypesData, error: frameTypesErr },
        { data: productsData, error: productsErr },
      ]) => {
        if (cancelled) return;

        if (brandsErr || categoriesErr || frameTypesErr || productsErr) {
          setError('No se pudieron cargar los productos o catálogos.');
        } else {
          setBrands(brandsData || []);
          setCategories(categoriesData || []);
          setFrameTypes(frameTypesData || []);
          setProducts(normalizeProducts(productsData));
        }

        setLoading(false);
      }
    );

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!brandDropdownOpen) return;

    const handleOutside = (event) => {
      if (
        brandFieldRef.current &&
        !brandFieldRef.current.contains(event.target)
      ) {
        setBrandDropdownOpen(false);
        setBrandSearch('');
      }
    };

    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        setBrandDropdownOpen(false);
        setBrandSearch('');
      }
    };

    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEscape, true);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEscape, true);
    };
  }, [brandDropdownOpen]);

  useEffect(() => {
    if (!modalOpen && !productToDelete) return;

    const handleKeyDown = (e) => {
      if (e.key !== 'Escape') return;
      if (productToDelete && !deleting) setProductToDelete(null);
      if (modalOpen && !saving) closeModal();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [modalOpen, productToDelete, saving, deleting, closeModal]);

  const selectedBrandObj = useMemo(
    () => brands.find((b) => String(b.id) === String(form.brand_id)) || null,
    [brands, form.brand_id]
  );

  const filteredBrands = useMemo(() => {
    const term = brandSearch.trim().toLowerCase();
    if (!term) return brands;
    return brands.filter((b) => (b.name || '').toLowerCase().includes(term));
  }, [brands, brandSearch]);

  const handleSubTabChange = (subTab) => {
    setActiveSubTab(subTab);
    setError('');
    if (subTab === 'products') {
      loadCatalogsAndProducts();
    }
  };

  const filteredProducts = useMemo(() => {
    return products.filter((item) => {
      if (selectedFilter === 'all') return true;
      if (selectedFilter === 'accesorios') {
        return (item.categories?.name || '').toLowerCase().includes('accesor');
      }
      return item.gender === selectedFilter;
    });
  }, [products, selectedFilter]);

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
    setCurrentPage(1);
  };

  const handlePageSelect = (page) => {
    if (page < 1 || page > totalPages || page === safePage) return;
    setCurrentPage(page);
    sectionTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const openCreateModal = () => {
    setEditingProduct(null);
    setForm(INITIAL_FORM);
    setBrandDropdownOpen(false);
    setBrandSearch('');
    setExistingImages([]);
    setImagesToDelete([]);
    setNewImages([]);
    setError('');
    setModalOpen(true);
  };

  const openEditModal = (product) => {
    setEditingProduct(product);
    setForm({
      name: product.name || '',
      description: product.description || '',
      price:
        product.price !== null && product.price !== undefined
          ? String(product.price)
          : '',
      brand_id: product.brand_id || '',
      category_id: product.category_id || '',
      frame_type_id: product.frame_type_id || '',
      gender: product.gender || 'unisex',
      is_active: Boolean(product.is_active),
      is_featured: Boolean(product.is_featured),
    });
    setBrandDropdownOpen(false);
    setBrandSearch('');
    setExistingImages(product.product_images || []);
    setImagesToDelete([]);
    setNewImages([]);
    setError('');
    setModalOpen(true);
  };

  const handleFieldChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleAddFiles = (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const baseOrder = existingImages.length + newImages.length;
    const usedAngles = new Set([
      ...existingImages.map((i) => i.angle),
      ...newImages.map((i) => i.angle),
    ]);

    const prepared = files.map((file, idx) => {
      const nextAngle =
        ANGLE_OPTIONS.find((opt) => !usedAngles.has(opt.value))?.value || 'extra';
      usedAngles.add(nextAngle);

      return {
        id: `${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
        file,
        preview: URL.createObjectURL(file),
        angle: nextAngle,
        sortOrder: baseOrder + idx,
      };
    });

    setNewImages((prev) => [...prev, ...prepared]);
    e.target.value = '';
  };

  const handleNewImageAngle = (id, angle) => {
    setNewImages((prev) =>
      prev.map((img) => (img.id === id ? { ...img, angle } : img))
    );
  };

  const handleRemoveNewImage = (id) => {
    setNewImages((prev) => {
      const target = prev.find((i) => i.id === id);
      if (target?.preview) URL.revokeObjectURL(target.preview);
      return prev.filter((i) => i.id !== id);
    });
  };

  const handleMarkExistingForDelete = (img) => {
    setExistingImages((prev) => prev.filter((i) => i.id !== img.id));
    setImagesToDelete((prev) => [...prev, img]);
  };

  const handleExistingImageAngle = (id, angle) => {
    setExistingImages((prev) =>
      prev.map((img) => (img.id === id ? { ...img, angle } : img))
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmedName = form.name.trim();
    if (!trimmedName) return;

    setSaving(true);
    setError('');

    try {
      const parsedPrice =
        form.price.trim() === '' ? null : Number(form.price.trim());

      const payload = {
        name: trimmedName,
        description: form.description.trim() || null,
        price:
          parsedPrice !== null && !Number.isNaN(parsedPrice) ? parsedPrice : null,
        brand_id: form.brand_id || null,
        category_id: form.category_id || null,
        frame_type_id: form.frame_type_id || null,
        gender: form.gender,
        is_active: form.is_active,
        is_featured: form.is_featured,
      };

      let productId = editingProduct?.id;

      if (editingProduct) {
        const { error: updateErr } = await supabase
          .from('products')
          .update(payload)
          .eq('id', editingProduct.id);
        if (updateErr) throw updateErr;
      } else {
        const { data: inserted, error: insertErr } = await supabase
          .from('products')
          .insert([payload])
          .select('id')
          .single();
        if (insertErr) throw insertErr;
        productId = inserted.id;
      }

      for (const img of imagesToDelete) {
        await deleteMediaByUrl(img.image_url);
        await supabase.from('product_images').delete().eq('id', img.id);
      }

      for (let i = 0; i < existingImages.length; i += 1) {
        const img = existingImages[i];
        await supabase
          .from('product_images')
          .update({ angle: img.angle, sort_order: i })
          .eq('id', img.id);
      }

      if (newImages.length > 0) {
        const uploadedRows = [];
        for (let i = 0; i < newImages.length; i += 1) {
          const item = newImages[i];
          const url = await uploadMedia(item.file, `products/${productId}`);
          uploadedRows.push({
            product_id: productId,
            angle: item.angle,
            image_url: url,
            sort_order: existingImages.length + i,
          });
        }

        const { error: imgInsertErr } = await supabase
          .from('product_images')
          .insert(uploadedRows);
        if (imgInsertErr) throw imgInsertErr;
      }

      closeModal();
      await loadCatalogsAndProducts();
    } catch (err) {
      setError(err.message || 'No se pudo guardar el producto.');
    } finally {
      setSaving(false);
    }
  };

  const confirmDeleteProduct = async () => {
    if (!productToDelete) return;
    setDeleting(true);
    setError('');

    try {
      const imgs = productToDelete.product_images || [];
      for (const img of imgs) {
        await deleteMediaByUrl(img.image_url);
      }

      const { error: delErr } = await supabase
        .from('products')
        .delete()
        .eq('id', productToDelete.id);
      if (delErr) throw delErr;

      setProducts((prev) => prev.filter((p) => p.id !== productToDelete.id));
      setProductToDelete(null);
    } catch {
      setError('No se pudo eliminar el producto.');
    } finally {
      setDeleting(false);
    }
  };

  const getCoverImage = (product) => {
    const imgs = product.product_images || [];
    const front = imgs.find((i) => i.angle === 'front');
    return front?.image_url || imgs[0]?.image_url || null;
  };

  return (
    <div ref={sectionTopRef} className="admin-section">
      {/* 1. Encabezado principal único según la vista activa */}
      <div className="admin-section-header">
        <div>
          <h1 className="admin-page-title">
            {activeSubTab === 'products' ? 'Productos' : 'Marcas y Tipos'}
          </h1>
          <p className="admin-page-desc">
            {activeSubTab === 'products'
              ? 'Gestiona los productos, precios e imágenes por ángulo del catálogo.'
              : 'Administra marcas, categorías y tipos de aro para el catálogo.'}
          </p>
        </div>
      </div>

      {/* 2. Pestañas de vista arriba: Productos | Marcas y Tipos */}
      <div className="admin-tabs" role="tablist" aria-label="Secciones de productos">
        <button
          type="button"
          role="tab"
          aria-selected={activeSubTab === 'products'}
          className={`admin-tab-btn ${activeSubTab === 'products' ? 'is-active' : ''}`}
          onClick={() => handleSubTabChange('products')}
        >
          <Glasses size={16} />
          <span>Productos</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeSubTab === 'catalogs'}
          className={`admin-tab-btn ${activeSubTab === 'catalogs' ? 'is-active' : ''}`}
          onClick={() => handleSubTabChange('catalogs')}
        >
          <Tags size={16} />
          <span>Marcas y Tipos</span>
        </button>
      </div>

      {activeSubTab === 'catalogs' ? (
        <AdminCatalogs />
      ) : (
        <>
          {/* 3. Filtros en una sola fila deslizable */}
          <div
            className="admin-tabs admin-filter-scroll"
            role="tablist"
            aria-label="Filtrar productos por género"
          >
            {FILTER_TABS.map((tab) => (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={selectedFilter === tab.key}
                className={`admin-tab-btn ${
                  selectedFilter === tab.key ? 'is-active' : ''
                }`}
                onClick={() => handleFilterChange(tab.key)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* 4. Botón de agregar debajo de las vistas y filtros */}
          <div className="admin-subaction-row">
            <button
              type="button"
              className="btn btn-primary admin-add-product-btn"
              onClick={openCreateModal}
            >
              <Plus size={18} strokeWidth={2} />
              <span>Nuevo producto</span>
            </button>
          </div>

          {error && <div className="admin-error">{error}</div>}

          {loading ? (
            <div className="admin-empty-box">Cargando productos...</div>
          ) : products.length === 0 ? (
            <div className="admin-empty-box">
              Todavía no hay productos registrados. Crea el primero desde el botón de arriba.
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="admin-empty-box">
              No hay productos registrados en esta categoría.
            </div>
          ) : (
            <>
              <div className="admin-products-grid">
                {visibleProducts.map((product) => {
                  const cover = getCoverImage(product);
                  const imgCount = product.product_images?.length || 0;

                  return (
                    <article key={product.id} className="admin-product-card">
                      <div className="admin-product-media">
                        {cover ? (
                          <img
                            src={cover}
                            alt={product.name}
                            className="admin-product-img"
                          />
                        ) : (
                          <div className="admin-product-noimg">Sin foto</div>
                        )}

                        <div className="admin-product-badges">
                          <span
                            className={`admin-badge ${
                              product.is_active ? 'is-success' : 'is-muted'
                            }`}
                          >
                            {product.is_active ? 'Activo' : 'Oculto'}
                          </span>
                          {product.is_featured && (
                            <span className="admin-badge is-gold">Destacado</span>
                          )}
                        </div>
                      </div>

                      <div className="admin-product-body">
                        <span className="admin-product-brand">
                          {product.brands?.name || 'Sin marca'}
                        </span>
                        <h2 className="admin-product-title">{product.name}</h2>

                        <p className="admin-product-meta">
                          {[
                            product.categories?.name,
                            product.frame_types?.name,
                            GENDER_OPTIONS.find((g) => g.value === product.gender)
                              ?.label,
                          ]
                            .filter(Boolean)
                            .join(' · ') || 'Sin clasificación'}
                        </p>

                        <div className="admin-product-price-row">
                          <span className="admin-product-price">
                            {product.price !== null && product.price !== undefined
                              ? `$${Number(product.price).toFixed(2)}`
                              : 'Consultar por WhatsApp'}
                          </span>
                          <span className="admin-product-count">
                            {imgCount} {imgCount === 1 ? 'foto' : 'fotos'}
                          </span>
                        </div>

                        <div className="admin-product-actions">
                          <button
                            type="button"
                            className="admin-icon-btn"
                            onClick={() => openEditModal(product)}
                            aria-label={`Editar ${product.name}`}
                          >
                            <Pencil size={16} strokeWidth={2} />
                          </button>
                          <button
                            type="button"
                            className="admin-icon-btn is-danger"
                            onClick={() => setProductToDelete(product)}
                            aria-label={`Eliminar ${product.name}`}
                          >
                            <Trash2 size={16} strokeWidth={2} />
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>

              {totalPages > 1 && (
                <nav
                  className="admin-pagination"
                  aria-label="Paginación de productos"
                >
                  <button
                    type="button"
                    className="admin-page-step"
                    onClick={() => handlePageSelect(safePage - 1)}
                    disabled={safePage === 1}
                    aria-label="Página anterior"
                  >
                    <ChevronLeft size={16} strokeWidth={2.2} />
                  </button>

                  <div className="admin-page-numbers">
                    {pageNumbers.map((page) => (
                      <button
                        key={page}
                        type="button"
                        className={`admin-page-box ${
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
                    className="admin-page-step"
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
        </>
      )}

      {/* Modal Crear / Editar Producto */}
      {modalOpen && (
        <div
          className="admin-modal-overlay"
          role="dialog"
          aria-modal="true"
          onClick={closeModal}
        >
          <div
            className="admin-modal admin-modal-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="admin-modal-header">
              <h2 className="admin-modal-title">
                {editingProduct ? 'Editar producto' : 'Nuevo producto'}
              </h2>
              <button
                type="button"
                className="admin-icon-btn"
                onClick={closeModal}
                aria-label="Cerrar"
              >
                <X size={18} strokeWidth={2} />
              </button>
            </div>

            <form className="admin-form" onSubmit={handleSubmit}>
              <div className="admin-form-grid">
                <div className="admin-field admin-field-full">
                  <label htmlFor="prod-name" className="admin-label">
                    Nombre del producto *
                  </label>
                  <input
                    id="prod-name"
                    name="name"
                    type="text"
                    className="admin-input"
                    value={form.name}
                    onChange={handleFieldChange}
                    placeholder="Ej. Aviador Clásico Dorado"
                    required
                    autoFocus
                  />
                </div>

                <div className="admin-field">
                  <label htmlFor="prod-price" className="admin-label">
                    Precio (opcional)
                  </label>
                  <input
                    id="prod-price"
                    name="price"
                    type="number"
                    step="0.01"
                    min="0"
                    className="admin-input"
                    value={form.price}
                    onChange={handleFieldChange}
                    placeholder="Vacío = Consultar por WhatsApp"
                  />
                </div>

                <div className="admin-field">
                  <label htmlFor="prod-gender" className="admin-label">
                    Género
                  </label>
                  <select
                    id="prod-gender"
                    name="gender"
                    className="admin-input"
                    value={form.gender}
                    onChange={handleFieldChange}
                  >
                    {GENDER_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="admin-field" ref={brandFieldRef}>
                  <label htmlFor="prod-brand-trigger" className="admin-label">
                    Marca
                  </label>

                  <div className="admin-brand-picker">
                    <button
                      id="prod-brand-trigger"
                      type="button"
                      className={`admin-input admin-brand-trigger ${
                        brandDropdownOpen ? 'is-open' : ''
                      }`}
                      aria-haspopup="listbox"
                      aria-expanded={brandDropdownOpen}
                      onClick={() => {
                        setBrandDropdownOpen((prev) => !prev);
                        setBrandSearch('');
                      }}
                    >
                      <span
                        className={
                          selectedBrandObj ? '' : 'admin-brand-placeholder'
                        }
                      >
                        {selectedBrandObj
                          ? selectedBrandObj.name
                          : 'Seleccionar marca'}
                      </span>
                      <ChevronDown size={16} strokeWidth={2} />
                    </button>

                    {brandDropdownOpen && (
                      <div
                        className="admin-brand-popover"
                        role="listbox"
                        aria-label="Seleccionar marca"
                      >
                        <div className="admin-brand-search-wrap">
                          <input
                            type="text"
                            className="admin-input admin-brand-search"
                            value={brandSearch}
                            onChange={(e) => setBrandSearch(e.target.value)}
                            placeholder="Buscar marca..."
                            autoFocus
                          />
                        </div>

                        <ul className="admin-brand-list">
                          <li>
                            <button
                              type="button"
                              className={`admin-brand-option ${
                                !form.brand_id ? 'is-selected' : ''
                              }`}
                              onClick={() => {
                                setForm((prev) => ({ ...prev, brand_id: '' }));
                                setBrandDropdownOpen(false);
                                setBrandSearch('');
                              }}
                            >
                              <span>Sin marca / Seleccionar marca</span>
                              {!form.brand_id && (
                                <Check size={15} strokeWidth={2.2} />
                              )}
                            </button>
                          </li>

                          {filteredBrands.length === 0 ? (
                            <li className="admin-brand-empty">
                              No se encontraron marcas con "{brandSearch}".
                            </li>
                          ) : (
                            filteredBrands.map((b) => {
                              const isSelected =
                                String(b.id) === String(form.brand_id);
                              return (
                                <li key={b.id}>
                                  <button
                                    type="button"
                                    className={`admin-brand-option ${
                                      isSelected ? 'is-selected' : ''
                                    }`}
                                    onClick={() => {
                                      setForm((prev) => ({
                                        ...prev,
                                        brand_id: b.id,
                                      }));
                                      setBrandDropdownOpen(false);
                                      setBrandSearch('');
                                    }}
                                  >
                                    <span>{b.name}</span>
                                    {isSelected && (
                                      <Check size={15} strokeWidth={2.2} />
                                    )}
                                  </button>
                                </li>
                              );
                            })
                          )}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>

                <div className="admin-field">
                  <label htmlFor="prod-category" className="admin-label">
                    Categoría
                  </label>
                  <select
                    id="prod-category"
                    name="category_id"
                    className="admin-input"
                    value={form.category_id}
                    onChange={handleFieldChange}
                  >
                    <option value="">Seleccionar categoría</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="admin-field admin-field-full">
                  <label htmlFor="prod-frame" className="admin-label">
                    Tipo de aro
                  </label>
                  <select
                    id="prod-frame"
                    name="frame_type_id"
                    className="admin-input"
                    value={form.frame_type_id}
                    onChange={handleFieldChange}
                  >
                    <option value="">Seleccionar tipo de aro</option>
                    {frameTypes.map((ft) => (
                      <option key={ft.id} value={ft.id}>
                        {ft.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="admin-field admin-field-full">
                  <label htmlFor="prod-desc" className="admin-label">
                    Descripción
                  </label>
                  <textarea
                    id="prod-desc"
                    name="description"
                    rows={3}
                    className="admin-input admin-textarea"
                    value={form.description}
                    onChange={handleFieldChange}
                    placeholder="Material del aro, protección UV, detalles del modelo..."
                  />
                </div>
              </div>

              <div className="admin-checks-row">
                <label className="admin-check-label">
                  <input
                    type="checkbox"
                    name="is_active"
                    checked={form.is_active}
                    onChange={handleFieldChange}
                  />
                  <Eye size={16} />
                  <span>Visible en catálogo</span>
                </label>

                <label className="admin-check-label">
                  <input
                    type="checkbox"
                    name="is_featured"
                    checked={form.is_featured}
                    onChange={handleFieldChange}
                  />
                  <Sparkles size={16} />
                  <span>Producto destacado</span>
                </label>
              </div>

              {/* Imágenes multi-ángulo */}
              <div className="admin-field">
                <label className="admin-label">
                  Imágenes multi-ángulo (frente, atrás, lados, detalle)
                </label>

                <label className="admin-file-drop">
                  <ImagePlus size={18} strokeWidth={1.9} />
                  <span>Seleccionar una o varias fotos</span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleAddFiles}
                    hidden
                  />
                </label>

                {existingImages.length > 0 && (
                  <div className="admin-angles-list">
                    {existingImages.map((img) => (
                      <div key={img.id} className="admin-angle-row">
                        <img
                          src={img.image_url}
                          alt={img.angle}
                          className="admin-angle-thumb"
                        />
                        <select
                          className="admin-input admin-angle-select"
                          value={img.angle}
                          onChange={(e) =>
                            handleExistingImageAngle(img.id, e.target.value)
                          }
                        >
                          {ANGLE_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          className="admin-icon-btn is-danger"
                          onClick={() => handleMarkExistingForDelete(img)}
                          aria-label="Quitar imagen"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {newImages.length > 0 && (
                  <div className="admin-angles-list">
                    {newImages.map((img) => (
                      <div key={img.id} className="admin-angle-row">
                        <img
                          src={img.preview}
                          alt={img.angle}
                          className="admin-angle-thumb"
                        />
                        <select
                          className="admin-input admin-angle-select"
                          value={img.angle}
                          onChange={(e) =>
                            handleNewImageAngle(img.id, e.target.value)
                          }
                        >
                          {ANGLE_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          className="admin-icon-btn is-danger"
                          onClick={() => handleRemoveNewImage(img.id)}
                          aria-label="Quitar nueva imagen"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="admin-modal-actions">
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={closeModal}
                  disabled={saving}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={saving}
                >
                  {saving ? 'Guardando...' : 'Guardar producto'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Confirmación de Eliminación */}
      {productToDelete && (
        <div
          className="admin-modal-overlay"
          role="dialog"
          aria-modal="true"
          onClick={() => !deleting && setProductToDelete(null)}
        >
          <div
            className="admin-modal admin-confirm-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="admin-confirm-icon">
              <AlertTriangle size={24} strokeWidth={2} />
            </div>

            <h2 className="admin-confirm-title">¿Eliminar producto?</h2>
            <p className="admin-confirm-text">
              Vas a eliminar <strong>"{productToDelete.name}"</strong> junto con
              sus imágenes asociadas. Esta acción no se puede deshacer.
            </p>

            <div className="admin-confirm-actions">
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setProductToDelete(null)}
                disabled={deleting}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="btn admin-btn-danger"
                onClick={confirmDeleteProduct}
                disabled={deleting}
              >
                {deleting ? 'Eliminando...' : 'Sí, eliminar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}