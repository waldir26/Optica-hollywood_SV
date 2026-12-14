import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { deleteMediaByUrl, uploadMedia } from '../../lib/storage';

const TABS = [
  { key: 'brands', label: 'Marcas', singular: 'marca', hasLogo: true, hasCarouselOption: true },
  { key: 'categories', label: 'Categorías', singular: 'categoría', hasLogo: false, hasCarouselOption: false },
  { key: 'frame_types', label: 'Tipos de Aro', singular: 'tipo de aro', hasLogo: false, hasCarouselOption: false },
];

const PAGE_SIZE = 10;

function getPaginationRange(currentPage, totalPages) {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, idx) => idx + 1);
  }

  const pages = [1];

  if (currentPage > 3) {
    pages.push('ellipsis-start');
  }

  const start = Math.max(2, currentPage - 1);
  const end = Math.min(totalPages - 1, currentPage + 1);

  for (let p = start; p <= end; p += 1) {
    pages.push(p);
  }

  if (currentPage < totalPages - 2) {
    pages.push('ellipsis-end');
  }

  pages.push(totalPages);
  return pages;
}

export default function AdminCatalogs() {
  const [activeTab, setActiveTab] = useState('brands');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Paginación
  const [currentPage, setCurrentPage] = useState(1);
  const sectionTopRef = useRef(null);

  // Modal de crear / editar
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [name, setName] = useState('');
  const [showInCarousel, setShowInCarousel] = useState(false);
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState('');
  const [saving, setSaving] = useState(false);

  // Modal de confirmación para eliminar
  const [itemToDelete, setItemToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const currentTab = TABS.find((t) => t.key === activeTab);

  const fetchItems = useCallback(async (table) => {
    setLoading(true);
    setError('');
    const { data, error: fetchError } = await supabase
      .from(table)
      .select('*')
      .order('name', { ascending: true });

    if (fetchError) {
      setError('No se pudieron cargar los registros.');
    } else {
      setItems(data || []);
    }
    setLoading(false);
  }, []);

  const closeModal = useCallback(() => {
    if (saving) return;
    setModalOpen(false);
    setEditingItem(null);
    setName('');
    setShowInCarousel(false);
    setLogoFile(null);
    setLogoPreview('');
  }, [saving]);

  useEffect(() => {
    let cancelled = false;

    supabase
      .from(activeTab)
      .select('*')
      .order('name', { ascending: true })
      .then(({ data, error: fetchError }) => {
        if (cancelled) return;

        if (fetchError) {
          setError('No se pudieron cargar los registros.');
        } else {
          setItems(data || []);
        }
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeTab]);

  useEffect(() => {
    if (!modalOpen && !itemToDelete) return;

    const handleKeyDown = (e) => {
      if (e.key !== 'Escape') return;
      if (itemToDelete && !deleting) setItemToDelete(null);
      if (modalOpen && !saving) closeModal();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [modalOpen, itemToDelete, saving, deleting, closeModal]);

  const sortedItems = useMemo(() => {
    if (!currentTab.hasCarouselOption) return items;

    return [...items].sort((a, b) => {
      const aInCarousel = a.show_in_carousel ? 1 : 0;
      const bInCarousel = b.show_in_carousel ? 1 : 0;
      if (aInCarousel !== bInCarousel) return bInCarousel - aInCarousel;
      return (a.name || '').localeCompare(b.name || '');
    });
  }, [items, currentTab.hasCarouselOption]);

  const totalPages = Math.max(1, Math.ceil(sortedItems.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);

  const visibleItems = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return sortedItems.slice(start, start + PAGE_SIZE);
  }, [sortedItems, safePage]);

  const paginationItems = useMemo(
    () => getPaginationRange(safePage, totalPages),
    [safePage, totalPages]
  );

  const handleTabChange = (tabKey) => {
    setActiveTab(tabKey);
    setCurrentPage(1);
  };

  const handlePageSelect = (page) => {
    if (page < 1 || page > totalPages || page === safePage) return;
    setCurrentPage(page);
    sectionTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const openCreateModal = () => {
    setEditingItem(null);
    setName('');
    setShowInCarousel(false);
    setLogoFile(null);
    setLogoPreview('');
    setError('');
    setModalOpen(true);
  };

  const openEditModal = (item) => {
    setEditingItem(item);
    setName(item.name || '');
    setShowInCarousel(Boolean(item.show_in_carousel));
    setLogoFile(null);
    setLogoPreview(item.logo_url || '');
    setError('');
    setModalOpen(true);
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLogoFile(file);
    setLogoPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) return;

    setSaving(true);
    setError('');

    try {
      let logoUrl = editingItem?.logo_url || null;

      if (currentTab.hasLogo && logoFile) {
        if (editingItem?.logo_url) {
          await deleteMediaByUrl(editingItem.logo_url);
        }
        logoUrl = await uploadMedia(logoFile, 'brands');
      }

      const payload = { name: trimmedName };
      if (currentTab.hasLogo) {
        payload.logo_url = logoUrl;
      }
      if (currentTab.hasCarouselOption) {
        payload.show_in_carousel = showInCarousel;
      }

      if (editingItem) {
        const { error: updateError } = await supabase
          .from(activeTab)
          .update(payload)
          .eq('id', editingItem.id);
        if (updateError) throw updateError;
      } else {
        const { error: insertError } = await supabase
          .from(activeTab)
          .insert([payload]);
        if (insertError) throw insertError;
      }

      closeModal();
      fetchItems(activeTab);
    } catch (err) {
      setError(err.message || 'Ocurrió un error al guardar.');
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!itemToDelete) return;
    setDeleting(true);
    setError('');

    try {
      if (currentTab.hasLogo && itemToDelete.logo_url) {
        await deleteMediaByUrl(itemToDelete.logo_url);
      }

      const { error: deleteError } = await supabase
        .from(activeTab)
        .delete()
        .eq('id', itemToDelete.id);

      if (deleteError) throw deleteError;
      setItems((prev) => prev.filter((i) => i.id !== itemToDelete.id));
      setItemToDelete(null);
    } catch {
      setError('No se pudo eliminar el registro.');
    } finally {
      setDeleting(false);
    }
  };

  const carouselBrandNames =
    currentTab.hasCarouselOption
      ? sortedItems
          .filter((item) => item.show_in_carousel)
          .map((item) => item.name)
      : [];

  return (
    <div ref={sectionTopRef} className="admin-section">
      <div className="admin-section-header">
        <div className="admin-tabs" role="tablist">
          {TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.key}
              className={`admin-tab-btn ${activeTab === tab.key ? 'is-active' : ''}`}
              onClick={() => handleTabChange(tab.key)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          className="btn btn-primary"
          onClick={openCreateModal}
        >
          <Plus size={18} strokeWidth={2} />
          <span>Nueva {currentTab.singular}</span>
        </button>
      </div>

      {error && <div className="admin-error">{error}</div>}

      {loading ? (
        <div className="admin-empty-box">Cargando {currentTab.label.toLowerCase()}...</div>
      ) : sortedItems.length === 0 ? (
        <div className="admin-empty-box">
          No hay {currentTab.label.toLowerCase()} registradas todavía.
        </div>
      ) : (
        <>
          <div className="admin-list-grid">
            {visibleItems.map((item) => (
              <div key={item.id} className="admin-item-card">
                <div className="admin-item-info">
                  {currentTab.hasLogo && item.logo_url && (
                    <img
                      src={item.logo_url}
                      alt={item.name}
                      className="admin-brand-thumb"
                    />
                  )}
                  <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                    <span className="admin-item-name">{item.name}</span>
                    {currentTab.hasCarouselOption && item.show_in_carousel && (
                      <small style={{ color: 'var(--gold-accent)', fontWeight: 600 }}>
                        En carrusel
                      </small>
                    )}
                  </div>
                </div>

                <div className="admin-item-actions">
                  <button
                    type="button"
                    className="admin-icon-btn"
                    onClick={() => openEditModal(item)}
                    aria-label={`Editar ${item.name}`}
                  >
                    <Pencil size={16} strokeWidth={2} />
                  </button>
                  <button
                    type="button"
                    className="admin-icon-btn is-danger"
                    onClick={() => setItemToDelete(item)}
                    aria-label={`Eliminar ${item.name}`}
                  >
                    <Trash2 size={16} strokeWidth={2} />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {totalPages > 1 && (
            <nav
              className="admin-pagination"
              aria-label={`Paginación de ${currentTab.label.toLowerCase()}`}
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
                {paginationItems.map((entry) =>
                  typeof entry === 'string' ? (
                    <span key={entry} className="admin-page-ellipsis" aria-hidden="true">
                      ...
                    </span>
                  ) : (
                    <button
                      key={entry}
                      type="button"
                      className={`admin-page-box ${
                        entry === safePage ? 'is-active' : ''
                      }`}
                      aria-current={entry === safePage ? 'page' : undefined}
                      onClick={() => handlePageSelect(entry)}
                    >
                      {entry}
                    </button>
                  )
                )}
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

          {currentTab.hasCarouselOption && (
            <p style={{ marginTop: '14px', fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
              <strong style={{ color: 'var(--text-primary)' }}>En el carrusel:</strong>{' '}
              {carouselBrandNames.length > 0
                ? carouselBrandNames.join(', ')
                : 'Ninguna marca seleccionada aún.'}
            </p>
          )}
        </>
      )}

      {/* Modal Crear / Editar */}
      {modalOpen && (
        <div
          className="admin-modal-overlay"
          role="dialog"
          aria-modal="true"
          onClick={closeModal}
        >
          <div className="admin-modal" onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal-header">
              <h2 className="admin-modal-title">
                {editingItem
                  ? `Editar ${currentTab.singular}`
                  : `Nueva ${currentTab.singular}`}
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
              <div className="admin-field">
                <label htmlFor="catalog-name" className="admin-label">
                  Nombre
                </label>
                <input
                  id="catalog-name"
                  type="text"
                  className="admin-input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={`Ej. ${
                    activeTab === 'brands'
                      ? 'Ray-Ban'
                      : activeTab === 'categories'
                        ? 'Aros ópticos'
                        : 'Aviador'
                  }`}
                  required
                  autoFocus
                />
              </div>

              {currentTab.hasCarouselOption && (
                <div className="admin-field">
                  <label className="admin-checkbox-row">
                    <input
                      type="checkbox"
                      checked={showInCarousel}
                      onChange={(e) => setShowInCarousel(e.target.checked)}
                    />
                    <span>Mostrar en el carrusel del Home</span>
                  </label>
                </div>
              )}

              {currentTab.hasLogo && (
                <div className="admin-field">
                  <label className="admin-label">Logo (opcional)</label>
                  <label className="admin-file-drop">
                    <Upload size={18} strokeWidth={1.9} />
                    <span>
                      {logoFile ? logoFile.name : 'Seleccionar imagen PNG o SVG'}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleFileChange}
                      hidden
                    />
                  </label>

                  {logoPreview && (
                    <div className="admin-logo-preview">
                      <img src={logoPreview} alt="Vista previa" />
                    </div>
                  )}
                </div>
              )}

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
                  {saving ? 'Guardando...' : 'Guardar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Confirmación de Eliminación */}
      {itemToDelete && (
        <div
          className="admin-modal-overlay"
          role="dialog"
          aria-modal="true"
          onClick={() => !deleting && setItemToDelete(null)}
        >
          <div
            className="admin-modal admin-confirm-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="admin-confirm-icon">
              <AlertTriangle size={24} strokeWidth={2} />
            </div>

            <h2 className="admin-confirm-title">
              ¿Eliminar {currentTab.singular}?
            </h2>
            <p className="admin-confirm-text">
              Estás a punto de eliminar <strong>"{itemToDelete.name}"</strong> de{' '}
              {currentTab.label}. Esta acción no se puede deshacer.
            </p>

            <div className="admin-confirm-actions">
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setItemToDelete(null)}
                disabled={deleting}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="btn admin-btn-danger"
                onClick={confirmDelete}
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