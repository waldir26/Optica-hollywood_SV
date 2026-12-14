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

function isVideoUrl(url) {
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

  // Archivos y vistas previas separados para imagen y video
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [videoFile, setVideoFile] = useState(null);
  const [videoPreview, setVideoPreview] = useState('');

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

  const clearPreviews = useCallback(() => {
    if (imagePreview && imageFile) {
      URL.revokeObjectURL(imagePreview);
    }
    if (videoPreview && videoFile) {
      URL.revokeObjectURL(videoPreview);
    }
  }, [imagePreview, imageFile, videoPreview, videoFile]);

  const closeModal = useCallback(() => {
    if (saving) return;
    clearPreviews();
    setModalOpen(false);
    setEditingPromo(null);
    setForm(INITIAL_FORM);
    setImageFile(null);
    setImagePreview('');
    setVideoFile(null);
    setVideoPreview('');
  }, [saving, clearPreviews]);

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
    setImageFile(null);
    setImagePreview('');
    setVideoFile(null);
    setVideoPreview('');
    setError('');
    setModalOpen(true);
  };

  const openEditModal = (promo) => {
    const existingMedia = promo.image_url || promo.media_url || '';
    const existingIsVideo = isVideoUrl(existingMedia);

    const resolvedImage = existingIsVideo ? '' : existingMedia;
    const resolvedVideo =
      promo.video_url || (existingIsVideo ? existingMedia : '');

    setEditingPromo(promo);
    setForm({
      title: promo.title || '',
      description: promo.description || '',
      discount_text: promo.discount_text || '',
      start_date: promo.start_date || '',
      end_date: promo.end_date || '',
      is_active: Boolean(promo.is_active),
    });
    setImageFile(null);
    setImagePreview(resolvedImage);
    setVideoFile(null);
    setVideoPreview(resolvedVideo);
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

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (imagePreview && imageFile) {
      URL.revokeObjectURL(imagePreview);
    }
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const handleVideoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (videoPreview && videoFile) {
      URL.revokeObjectURL(videoPreview);
    }
    setVideoFile(file);
    setVideoPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmedTitle = form.title.trim();
    if (!trimmedTitle) return;

    setSaving(true);
    setError('');

    try {
      const prevRawMedia = editingPromo?.image_url || editingPromo?.media_url || null;
      const prevWasVideo = isVideoUrl(prevRawMedia);
      const prevImageUrl = prevWasVideo ? null : prevRawMedia;
      const prevVideoUrl =
        editingPromo?.video_url || (prevWasVideo ? prevRawMedia : null);

      let finalImageUrl = prevImageUrl;
      let finalVideoUrl = prevVideoUrl;

      if (imageFile) {
        if (prevImageUrl) {
          await deleteMediaByUrl(prevImageUrl);
        }
        finalImageUrl = await uploadMedia(imageFile, 'promotions');
      }

      if (videoFile) {
        if (prevVideoUrl) {
          await deleteMediaByUrl(prevVideoUrl);
        }
        finalVideoUrl = await uploadMedia(videoFile, 'promotions');
      }

      // image_url guarda la imagen si existe; si solo hay video, mantiene compatibilidad
      const payload = {
        title: trimmedTitle,
        description: form.description.trim() || null,
        discount_text: form.discount_text.trim() || null,
        start_date: form.start_date || null,
        end_date: form.end_date || null,
        image_url: finalImageUrl || null,
        video_url: finalVideoUrl || null,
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
      const urlsToDelete = [
        promoToDelete.image_url,
        promoToDelete.video_url,
        promoToDelete.media_url,
      ].filter(Boolean);

      const uniqueUrls = [...new Set(urlsToDelete)];
      for (const url of uniqueUrls) {
        await deleteMediaByUrl(url);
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
            const rawMedia = promo.image_url || promo.media_url || null;
            const cardImage = !isVideoUrl(rawMedia) ? rawMedia : null;
            const cardVideo =
              promo.video_url || (isVideoUrl(rawMedia) ? rawMedia : null);

            return (
              <article key={promo.id} className="admin-product-card">
                <div className="admin-product-media">
                  {cardVideo ? (
                    <video
                      src={`${cardVideo}#t=0.001`}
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
                  ) : cardImage ? (
                    <img
                      src={cardImage}
                      alt={promo.title}
                      className="admin-product-img"
                    />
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

              <div className="admin-form-grid">
                <div className="admin-field">
                  <label className="admin-label">
                    Imagen promocional (para inicio y tarjeta)
                  </label>
                  <label className="admin-file-drop">
                    <Upload size={18} strokeWidth={1.9} />
                    <span>
                      {imageFile ? imageFile.name : 'Seleccionar imagen'}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageChange}
                      hidden
                    />
                  </label>

                  {imagePreview && (
                    <div className="admin-logo-preview">
                      <img src={imagePreview} alt="Vista previa de imagen" />
                    </div>
                  )}
                </div>

                <div className="admin-field">
                  <label className="admin-label">
                    Video promocional (opcional, misma promoción)
                  </label>
                  <label className="admin-file-drop">
                    <Upload size={18} strokeWidth={1.9} />
                    <span>
                      {videoFile ? videoFile.name : 'Seleccionar video'}
                    </span>
                    <input
                      type="file"
                      accept="video/*"
                      onChange={handleVideoChange}
                      hidden
                    />
                  </label>

                  {videoPreview && (
                    <div className="admin-logo-preview">
                      <video
                        src={videoPreview}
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
                    </div>
                  )}
                </div>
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