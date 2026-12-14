import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  Pencil,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { deleteMediaByUrl, uploadMedia } from '../../lib/storage';

const INITIAL_FORM = {
  title: '',
  description: '',
  discount_text: '',
  start_date: '',
  end_date: '',
  is_active: true,
};

function isVideoMedia(url, file) {
  if (file?.type?.startsWith('video/')) return true;
  if (!url) return false;
  return /\.(mp4|webm|mov|ogg)(\?|$)/i.test(url);
}

export default function AdminPromotions() {
  const [promotions, setPromotions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Modal crear / editar
  const [modalOpen, setModalOpen] = useState(false);
  const [editingPromo, setEditingPromo] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [mediaFile, setMediaFile] = useState(null);
  const [mediaPreview, setMediaPreview] = useState('');
  const [saving, setSaving] = useState(false);

  // Modal confirmar eliminación
  const [promoToDelete, setPromoToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadPromotions = useCallback(async () => {
    setLoading(true);
    setError('');
    const { data, error: fetchErr } = await supabase
      .from('promotions')
      .select('*')
      .order('created_at', { ascending: false });

    if (fetchErr) {
      setError('No se pudieron cargar las promociones.');
    } else {
      setPromotions(data || []);
    }
    setLoading(false);
  }, []);

  const closeModal = useCallback(() => {
    if (saving) return;
    if (mediaPreview && mediaFile) {
      URL.revokeObjectURL(mediaPreview);
    }
    setModalOpen(false);
    setEditingPromo(null);
    setForm(INITIAL_FORM);
    setMediaFile(null);
    setMediaPreview('');
  }, [saving, mediaPreview, mediaFile]);

  useEffect(() => {
    let active = true;

    supabase
      .from('promotions')
      .select('*')
      .order('created_at', { ascending: false })
      .then(({ data, error: fetchErr }) => {
        if (!active) return;
        if (fetchErr) {
          setError('No se pudieron cargar las promociones.');
        } else {
          setPromotions(data || []);
        }
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!modalOpen && !promoToDelete) return;

    const handleKeyDown = (e) => {
      if (e.key !== 'Escape') return;
      if (promoToDelete && !deleting) setPromoToDelete(null);
      if (modalOpen && !saving) closeModal();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [modalOpen, promoToDelete, saving, deleting, closeModal]);

  const openCreateModal = () => {
    setEditingPromo(null);
    setForm(INITIAL_FORM);
    setMediaFile(null);
    setMediaPreview('');
    setError('');
    setModalOpen(true);
  };

  const openEditModal = (promo) => {
    setEditingPromo(promo);
    setForm({
      title: promo.title || '',
      description: promo.description || '',
      discount_text: promo.discount_text || '',
      start_date: promo.start_date || '',
      end_date: promo.end_date || '',
      is_active: Boolean(promo.is_active),
    });
    setMediaFile(null);
    setMediaPreview(promo.image_url || '');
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

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (mediaPreview && mediaFile) {
      URL.revokeObjectURL(mediaPreview);
    }
    setMediaFile(file);
    setMediaPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmedTitle = form.title.trim();
    if (!trimmedTitle) return;

    setSaving(true);
    setError('');

    try {
      let mediaUrl = editingPromo?.image_url || null;

      if (mediaFile) {
        if (editingPromo?.image_url) {
          await deleteMediaByUrl(editingPromo.image_url);
        }
        mediaUrl = await uploadMedia(mediaFile, 'promotions');
      }

      const payload = {
        title: trimmedTitle,
        description: form.description.trim() || null,
        discount_text: form.discount_text.trim() || null,
        start_date: form.start_date || null,
        end_date: form.end_date || null,
        image_url: mediaUrl,
        is_active: form.is_active,
      };

      if (editingPromo) {
        const { error: updErr } = await supabase
          .from('promotions')
          .update(payload)
          .eq('id', editingPromo.id);
        if (updErr) throw updErr;
      } else {
        const { error: insErr } = await supabase
          .from('promotions')
          .insert([payload]);
        if (insErr) throw insErr;
      }

      closeModal();
      await loadPromotions();
    } catch (err) {
      setError(err.message || 'No se pudo guardar la promoción.');
    } finally {
      setSaving(false);
    }
  };

  const confirmDeletePromo = async () => {
    if (!promoToDelete) return;
    setDeleting(true);
    setError('');

    try {
      if (promoToDelete.image_url) {
        await deleteMediaByUrl(promoToDelete.image_url);
      }

      const { error: delErr } = await supabase
        .from('promotions')
        .delete()
        .eq('id', promoToDelete.id);
      if (delErr) throw delErr;

      setPromotions((prev) => prev.filter((p) => p.id !== promoToDelete.id));
      setPromoToDelete(null);
    } catch {
      setError('No se pudo eliminar la promoción.');
    } finally {
      setDeleting(false);
    }
  };

  const previewIsVideo = isVideoMedia(mediaPreview, mediaFile);

  return (
    <div className="admin-section">
      <div className="admin-section-header">
        <div>
          <h1 className="admin-page-title">Promociones</h1>
          <p className="admin-page-desc">
            Crea y administra ofertas, combos o descuentos visibles en la web.
          </p>
        </div>

        <button
          type="button"
          className="btn btn-primary"
          onClick={openCreateModal}
        >
          <Plus size={18} strokeWidth={2} />
          <span>Nueva promoción</span>
        </button>
      </div>

      {error && <div className="admin-error">{error}</div>}

      {loading ? (
        <div className="admin-empty-box">Cargando promociones...</div>
      ) : promotions.length === 0 ? (
        <div className="admin-empty-box">
          No hay promociones registradas todavía.
        </div>
      ) : (
        <div className="admin-products-grid">
          {promotions.map((promo) => {
            const promoIsVideo = isVideoMedia(promo.image_url);
            return (
              <article key={promo.id} className="admin-product-card">
                <div className="admin-product-media">
                  {promo.image_url ? (
                    promoIsVideo ? (
                      <video
                        src={`${promo.image_url}#t=0.001`}
                        className="admin-product-img"
                        autoPlay
                        loop
                        muted
                        playsInline
                        preload="metadata"
                        disablePictureInPicture
                        controlsList="nodownload noplaybackrate"
                        onContextMenu={(e) => e.preventDefault()}
                      />
                    ) : (
                      <img
                        src={promo.image_url}
                        alt={promo.title}
                        className="admin-product-img"
                      />
                    )
                  ) : (
                    <div className="admin-product-noimg">Sin archivo</div>
                  )}

                  <div className="admin-product-badges">
                    <span
                      className={`admin-badge ${
                        promo.is_active ? 'is-success' : 'is-muted'
                      }`}
                    >
                      {promo.is_active ? 'Activa' : 'Inactiva'}
                    </span>
                    {promo.discount_text && (
                      <span className="admin-badge is-gold">
                        {promo.discount_text}
                      </span>
                    )}
                  </div>
                </div>

                <div className="admin-product-body">
                  <h2 className="admin-product-title">{promo.title}</h2>
                  {promo.description && (
                    <p className="admin-product-meta">{promo.description}</p>
                  )}

                  {(promo.start_date || promo.end_date) && (
                    <div className="admin-promo-dates">
                      <Calendar size={14} />
                      <span>
                        {promo.start_date || 'Inicio libre'} →{' '}
                        {promo.end_date || 'Sin fecha fin'}
                      </span>
                    </div>
                  )}

                  <div className="admin-product-actions">
                    <button
                      type="button"
                      className="admin-icon-btn"
                      onClick={() => openEditModal(promo)}
                      aria-label={`Editar ${promo.title}`}
                    >
                      <Pencil size={16} strokeWidth={2} />
                    </button>
                    <button
                      type="button"
                      className="admin-icon-btn is-danger"
                      onClick={() => setPromoToDelete(promo)}
                      aria-label={`Eliminar ${promo.title}`}
                    >
                      <Trash2 size={16} strokeWidth={2} />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Modal Crear / Editar */}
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
                {editingPromo ? 'Editar promoción' : 'Nueva promoción'}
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
                <div className="admin-field">
                  <label htmlFor="promo-title" className="admin-label">
                    Título *
                  </label>
                  <input
                    id="promo-title"
                    name="title"
                    type="text"
                    className="admin-input"
                    value={form.title}
                    onChange={handleFieldChange}
                    placeholder="Ej. 2x1 en aros seleccionados"
                    required
                    autoFocus
                  />
                </div>

                <div className="admin-field">
                  <label htmlFor="promo-discount" className="admin-label">
                    Etiqueta / Descuento
                  </label>
                  <input
                    id="promo-discount"
                    name="discount_text"
                    type="text"
                    className="admin-input"
                    value={form.discount_text}
                    onChange={handleFieldChange}
                    placeholder="Ej. 20% OFF o 2x1"
                  />
                </div>

                <div className="admin-field">
                  <label htmlFor="promo-start" className="admin-label">
                    Fecha inicio
                  </label>
                  <input
                    id="promo-start"
                    name="start_date"
                    type="date"
                    className="admin-input"
                    value={form.start_date}
                    onChange={handleFieldChange}
                  />
                </div>

                <div className="admin-field">
                  <label htmlFor="promo-end" className="admin-label">
                    Fecha fin
                  </label>
                  <input
                    id="promo-end"
                    name="end_date"
                    type="date"
                    className="admin-input"
                    value={form.end_date}
                    onChange={handleFieldChange}
                  />
                </div>

                <div className="admin-field admin-field-full">
                  <label htmlFor="promo-desc" className="admin-label">
                    Descripción
                  </label>
                  <textarea
                    id="promo-desc"
                    name="description"
                    rows={3}
                    className="admin-input admin-textarea"
                    value={form.description}
                    onChange={handleFieldChange}
                    placeholder="Detalles o condiciones de la promoción..."
                  />
                </div>
              </div>

              <div className="admin-field">
                <label className="admin-label">Imagen o video promocional</label>
                <label className="admin-file-drop">
                  <Upload size={18} strokeWidth={1.9} />
                  <span>
                    {mediaFile ? mediaFile.name : 'Seleccionar imagen o video'}
                  </span>
                  <input
                    type="file"
                    accept="image/*,video/*"
                    onChange={handleFileChange}
                    hidden
                  />
                </label>

                {mediaPreview && (
                  <div className="admin-logo-preview">
                    {previewIsVideo ? (
                      <video
                        src={mediaPreview}
                        autoPlay
                        loop
                        muted
                        playsInline
                        disablePictureInPicture
                        controlsList="nodownload noplaybackrate"
                        onContextMenu={(e) => e.preventDefault()}
                        style={{
                          width: '100%',
                          maxHeight: '220px',
                          objectFit: 'cover',
                          borderRadius: '12px',
                        }}
                      />
                    ) : (
                      <img src={mediaPreview} alt="Vista previa" />
                    )}
                  </div>
                )}
              </div>

              <label className="admin-check-label">
                <input
                  type="checkbox"
                  name="is_active"
                  checked={form.is_active}
                  onChange={handleFieldChange}
                />
                <span>Promoción activa</span>
              </label>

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
                  {saving ? 'Guardando...' : 'Guardar promoción'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Confirmar Eliminación */}
      {promoToDelete && (
        <div
          className="admin-modal-overlay"
          role="dialog"
          aria-modal="true"
          onClick={() => !deleting && setPromoToDelete(null)}
        >
          <div
            className="admin-modal admin-confirm-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="admin-confirm-icon">
              <AlertTriangle size={24} strokeWidth={2} />
            </div>

            <h2 className="admin-confirm-title">¿Eliminar promoción?</h2>
            <p className="admin-confirm-text">
              Vas a eliminar <strong>"{promoToDelete.title}"</strong>. Esta acción
              no se puede deshacer.
            </p>

            <div className="admin-confirm-actions">
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setPromoToDelete(null)}
                disabled={deleting}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="btn admin-btn-danger"
                onClick={confirmDeletePromo}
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