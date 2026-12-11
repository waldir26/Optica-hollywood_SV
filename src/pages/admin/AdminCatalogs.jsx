import { useEffect, useState } from 'react';
import { Pencil, Plus, Trash2, Upload, X } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { deleteMediaByUrl, uploadMedia } from '../../lib/storage';

const TABS = [
  { key: 'brands', label: 'Marcas', singular: 'marca', hasLogo: true },
  { key: 'categories', label: 'Categorías', singular: 'categoría', hasLogo: false },
  { key: 'frame_types', label: 'Tipos de Aro', singular: 'tipo de aro', hasLogo: false },
];

export default function AdminCatalogs() {
  const [activeTab, setActiveTab] = useState('brands');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Estado del modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [name, setName] = useState('');
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState('');
  const [saving, setSaving] = useState(false);

  const currentTab = TABS.find((t) => t.key === activeTab);

  const fetchItems = async (table) => {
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
  };

  useEffect(() => {
    fetchItems(activeTab);
  }, [activeTab]);

  const openCreateModal = () => {
    setEditingItem(null);
    setName('');
    setLogoFile(null);
    setLogoPreview('');
    setError('');
    setModalOpen(true);
  };

  const openEditModal = (item) => {
    setEditingItem(item);
    setName(item.name || '');
    setLogoFile(null);
    setLogoPreview(item.logo_url || '');
    setError('');
    setModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;
    setModalOpen(false);
    setEditingItem(null);
    setName('');
    setLogoFile(null);
    setLogoPreview('');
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

      const payload = currentTab.hasLogo
        ? { name: trimmedName, logo_url: logoUrl }
        : { name: trimmedName };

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

  const handleDelete = async (item) => {
    const confirmed = window.confirm(
      `¿Eliminar "${item.name}" de ${currentTab.label}?`
    );
    if (!confirmed) return;

    try {
      if (currentTab.hasLogo && item.logo_url) {
        await deleteMediaByUrl(item.logo_url);
      }

      const { error: deleteError } = await supabase
        .from(activeTab)
        .delete()
        .eq('id', item.id);

      if (deleteError) throw deleteError;
      setItems((prev) => prev.filter((i) => i.id !== item.id));
    } catch {
      setError('No se pudo eliminar el registro.');
    }
  };

  return (
    <div className="admin-section">
      <div className="admin-section-header">
        <div>
          <h1 className="admin-page-title">Marcas, Categorías y Tipos de Aro</h1>
          <p className="admin-page-desc">
            Administra las listas base que se usarán en el catálogo y el carrusel.
          </p>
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

      <div className="admin-tabs" role="tablist">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.key}
            className={`admin-tab-btn ${activeTab === tab.key ? 'is-active' : ''}`}
            onClick={() => setActiveTab(tab.key)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {error && <div className="admin-error">{error}</div>}

      {loading ? (
        <div className="admin-empty-box">Cargando {currentTab.label.toLowerCase()}...</div>
      ) : items.length === 0 ? (
        <div className="admin-empty-box">
          No hay {currentTab.label.toLowerCase()} registradas todavía.
        </div>
      ) : (
        <div className="admin-list-grid">
          {items.map((item) => (
            <div key={item.id} className="admin-item-card">
              <div className="admin-item-info">
                {currentTab.hasLogo && item.logo_url && (
                  <img
                    src={item.logo_url}
                    alt={item.name}
                    className="admin-brand-thumb"
                  />
                )}
                <span className="admin-item-name">{item.name}</span>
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
                  onClick={() => handleDelete(item)}
                  aria-label={`Eliminar ${item.name}`}
                >
                  <Trash2 size={16} strokeWidth={2} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <div
          className="admin-modal-overlay"
          role="dialog"
          aria-modal="true"
          onClick={closeModal}
        >
          <div
            className="admin-modal"
            onClick={(e) => e.stopPropagation()}
          >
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
    </div>
  );
}