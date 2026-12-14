import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Clock,
  Film,
  MapPin,
  Pencil,
  Plus,
  Save,
  Stethoscope,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { deleteMediaByUrl, uploadMedia } from '../../lib/storage';

const INITIAL_OPT_FORM = {
  name: '',
  specialty: '',
  bio: '',
  credentials: '',
  media_type: 'image',
  is_active: true,
};

const DAYS_OF_WEEK = [
  { value: 1, label: 'Lunes' },
  { value: 2, label: 'Martes' },
  { value: 3, label: 'Miércoles' },
  { value: 4, label: 'Jueves' },
  { value: 5, label: 'Viernes' },
  { value: 6, label: 'Sábado' },
  { value: 0, label: 'Domingo' },
];

const INITIAL_MEDIA_FORM = {
  title: '',
  media_type: 'image',
  sort_order: 0,
  is_active: true,
};

function buildDefaultHours() {
  return DAYS_OF_WEEK.map((d) => ({
    day_of_week: d.value,
    label: d.label,
    open_time: '08:30',
    close_time: '17:30',
    is_closed: d.value === 0,
    id: null,
  }));
}

function mergeBusinessHours(hoursData) {
  return DAYS_OF_WEEK.map((day) => {
    const existing = (hoursData || []).find(
      (h) => Number(h.day_of_week) === day.value
    );
    if (existing) {
      return {
        id: existing.id,
        day_of_week: day.value,
        label: day.label,
        open_time: (existing.open_time || '08:30').slice(0, 5),
        close_time: (existing.close_time || '17:30').slice(0, 5),
        is_closed: Boolean(existing.is_closed),
      };
    }
    return {
      id: null,
      day_of_week: day.value,
      label: day.label,
      open_time: '08:30',
      close_time: '17:30',
      is_closed: day.value === 0,
    };
  });
}

function LocalAndHoursTab() {
  const [mediaList, setMediaList] = useState([]);
  const [hoursList, setHoursList] = useState(buildDefaultHours);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [hoursSavedMsg, setHoursSavedMsg] = useState('');
  const [savingHours, setSavingHours] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingMedia, setEditingMedia] = useState(null);
  const [form, setForm] = useState(INITIAL_MEDIA_FORM);
  const [mediaFile, setMediaFile] = useState(null);
  const [mediaPreview, setMediaPreview] = useState('');
  const [savingMedia, setSavingMedia] = useState(false);

  const [mediaToDelete, setMediaToDelete] = useState(null);
  const [deletingMedia, setDeletingMedia] = useState(false);

  const loadLocationData = useCallback(async () => {
    setLoading(true);
    setError('');

    const [
      { data: mediaData, error: mediaErr },
      { data: hoursData, error: hoursErr },
    ] = await Promise.all([
      supabase
        .from('local_media')
        .select('*')
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: false }),
      supabase.from('business_hours').select('*'),
    ]);

    if (mediaErr || hoursErr) {
      setError('No se pudo cargar la información del local o los horarios.');
    } else {
      setMediaList(mediaData || []);
      setHoursList(mergeBusinessHours(hoursData));
    }

    setLoading(false);
  }, []);

  const closeModal = useCallback(() => {
    if (savingMedia) return;
    if (mediaPreview && mediaFile) {
      URL.revokeObjectURL(mediaPreview);
    }
    setModalOpen(false);
    setEditingMedia(null);
    setForm(INITIAL_MEDIA_FORM);
    setMediaFile(null);
    setMediaPreview('');
  }, [savingMedia, mediaPreview, mediaFile]);

  useEffect(() => {
    let cancelled = false;

    Promise.all([
      supabase
        .from('local_media')
        .select('*')
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: false }),
      supabase.from('business_hours').select('*'),
    ]).then(([{ data: mediaData, error: mediaErr }, { data: hoursData, error: hoursErr }]) => {
      if (cancelled) return;

      if (mediaErr || hoursErr) {
        setError('No se pudo cargar la información del local o los horarios.');
      } else {
        setMediaList(mediaData || []);
        setHoursList(mergeBusinessHours(hoursData));
      }

      setLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!modalOpen && !mediaToDelete) return;

    const handleKeyDown = (e) => {
      if (e.key !== 'Escape') return;
      if (mediaToDelete && !deletingMedia) setMediaToDelete(null);
      if (modalOpen && !savingMedia) closeModal();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [modalOpen, mediaToDelete, savingMedia, deletingMedia, closeModal]);

  const openCreateModal = () => {
    setEditingMedia(null);
    setForm({
      ...INITIAL_MEDIA_FORM,
      sort_order: mediaList.length,
    });
    setMediaFile(null);
    setMediaPreview('');
    setError('');
    setModalOpen(true);
  };

  const openEditModal = (item) => {
    setEditingMedia(item);
    setForm({
      title: item.title || '',
      media_type: item.media_type === 'video' ? 'video' : 'image',
      sort_order: item.sort_order ?? 0,
      is_active: Boolean(item.is_active),
    });
    setMediaFile(null);
    setMediaPreview(item.media_url || '');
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
    const detectedType = file.type.startsWith('video/') ? 'video' : 'image';
    setMediaFile(file);
    setMediaPreview(URL.createObjectURL(file));
    setForm((prev) => ({ ...prev, media_type: detectedType }));
  };

  const handleMediaSubmit = async (e) => {
    e.preventDefault();
    if (!editingMedia && !mediaFile) {
      setError('Selecciona una imagen o video para subir.');
      return;
    }

    setSavingMedia(true);
    setError('');

    try {
      let mediaUrl = editingMedia?.media_url || null;

      if (mediaFile) {
        if (editingMedia?.media_url) {
          await deleteMediaByUrl(editingMedia.media_url);
        }
        mediaUrl = await uploadMedia(mediaFile, 'local');
      }

      const payload = {
        title: form.title.trim() || null,
        media_url: mediaUrl,
        media_type: form.media_type === 'video' ? 'video' : 'image',
        sort_order: Number(form.sort_order) || 0,
        is_active: form.is_active,
      };

      if (editingMedia) {
        const { error: updErr } = await supabase
          .from('local_media')
          .update(payload)
          .eq('id', editingMedia.id);
        if (updErr) throw updErr;
      } else {
        const { error: insErr } = await supabase
          .from('local_media')
          .insert([payload]);
        if (insErr) throw insErr;
      }

      closeModal();
      await loadLocationData();
    } catch (err) {
      setError(err.message || 'No se pudo guardar el archivo del local.');
    } finally {
      setSavingMedia(false);
    }
  };

  const confirmDeleteMedia = async () => {
    if (!mediaToDelete) return;
    setDeletingMedia(true);
    setError('');

    try {
      if (mediaToDelete.media_url) {
        await deleteMediaByUrl(mediaToDelete.media_url);
      }

      const { error: delErr } = await supabase
        .from('local_media')
        .delete()
        .eq('id', mediaToDelete.id);
      if (delErr) throw delErr;

      setMediaList((prev) => prev.filter((m) => m.id !== mediaToDelete.id));
      setMediaToDelete(null);
    } catch {
      setError('No se pudo eliminar el archivo.');
    } finally {
      setDeletingMedia(false);
    }
  };

  const handleHourChange = (dayOfWeek, field, value) => {
    setHoursSavedMsg('');
    setHoursList((prev) =>
      prev.map((row) =>
        row.day_of_week === dayOfWeek ? { ...row, [field]: value } : row
      )
    );
  };

  const handleSaveHours = async (e) => {
    e.preventDefault();
    setSavingHours(true);
    setError('');
    setHoursSavedMsg('');

    try {
      for (const row of hoursList) {
        const payload = {
          day_of_week: row.day_of_week,
          open_time: row.open_time || '08:30',
          close_time: row.close_time || '17:30',
          is_closed: row.is_closed,
        };

        if (row.id) {
          const { error: updErr } = await supabase
            .from('business_hours')
            .update(payload)
            .eq('id', row.id);
          if (updErr) throw updErr;
        } else {
          const { error: insErr } = await supabase
            .from('business_hours')
            .insert([payload]);
          if (insErr) throw insErr;
        }
      }

      await loadLocationData();
      setHoursSavedMsg('Horarios guardados correctamente.');
    } catch (err) {
      setError(err.message || 'No se pudieron guardar los horarios.');
    } finally {
      setSavingHours(false);
    }
  };

  return (
    <>
      <div className="admin-subaction-row">
        <button
          type="button"
          className="btn btn-primary"
          onClick={openCreateModal}
        >
          <Plus size={18} strokeWidth={2} />
          <span>Agregar foto o video</span>
        </button>
      </div>

      {error && <div className="admin-error">{error}</div>}

      {loading ? (
        <div className="admin-empty-box">Cargando información del local...</div>
      ) : (
        <>
          <div className="admin-section">
            <h2 className="admin-subtitle">Galería del local</h2>

            {mediaList.length === 0 ? (
              <div className="admin-empty-box">
                No hay fotos ni videos del local registrados todavía.
              </div>
            ) : (
              <div className="admin-products-grid">
                {mediaList.map((item) => (
                  <article key={item.id} className="admin-product-card">
                    <div className="admin-product-media">
                      {item.media_type === 'video' ? (
                        <video
                          src={item.media_url}
                          controls
                          playsInline
                          preload="metadata"
                          className="admin-product-img"
                        />
                      ) : (
                        <img
                          src={item.media_url}
                          alt={item.title || 'Foto del local'}
                          className="admin-product-img"
                        />
                      )}

                      <div className="admin-product-badges">
                        <span
                          className={`admin-badge ${
                            item.is_active ? 'is-success' : 'is-muted'
                          }`}
                        >
                          {item.is_active ? 'Visible' : 'Oculto'}
                        </span>
                        <span className="admin-badge is-gold">
                          {item.media_type === 'video' ? 'Video' : 'Foto'}
                        </span>
                      </div>
                    </div>

                    <div className="admin-product-body">
                      <h3 className="admin-product-title">
                        {item.title || 'Sin título'}
                      </h3>
                      <p className="admin-product-meta">
                        Orden: {item.sort_order ?? 0}
                      </p>

                      <div className="admin-product-actions">
                        <button
                          type="button"
                          className="admin-icon-btn"
                          onClick={() => openEditModal(item)}
                          aria-label={`Editar ${item.title || 'archivo'}`}
                        >
                          <Pencil size={16} strokeWidth={2} />
                        </button>
                        <button
                          type="button"
                          className="admin-icon-btn is-danger"
                          onClick={() => setMediaToDelete(item)}
                          aria-label={`Eliminar ${item.title || 'archivo'}`}
                        >
                          <Trash2 size={16} strokeWidth={2} />
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>

          <form className="admin-hours-card" onSubmit={handleSaveHours}>
            <div className="admin-hours-header">
              <div className="admin-hours-title-row">
                <Clock size={20} strokeWidth={2} />
                <h2 className="admin-subtitle">Horarios de atención</h2>
              </div>

              <button
                type="submit"
                className="btn btn-primary"
                disabled={savingHours}
              >
                <Save size={17} strokeWidth={2} />
                <span>{savingHours ? 'Guardando...' : 'Guardar horarios'}</span>
              </button>
            </div>

            {hoursSavedMsg && (
              <div className="admin-success-banner">{hoursSavedMsg}</div>
            )}

            <div className="admin-hours-list">
              {hoursList.map((row) => (
                <div key={row.day_of_week} className="admin-hour-row">
                  <span className="admin-hour-day">{row.label}</span>

                  <label className="admin-check-label">
                    <input
                      type="checkbox"
                      checked={row.is_closed}
                      onChange={(e) =>
                        handleHourChange(
                          row.day_of_week,
                          'is_closed',
                          e.target.checked
                        )
                      }
                    />
                    <span>Cerrado</span>
                  </label>

                  <div className="admin-hour-times">
                    <input
                      type="time"
                      className="admin-input admin-time-input"
                      value={row.open_time}
                      disabled={row.is_closed}
                      onChange={(e) =>
                        handleHourChange(
                          row.day_of_week,
                          'open_time',
                          e.target.value
                        )
                      }
                      aria-label={`Hora de apertura ${row.label}`}
                    />
                    <span className="admin-hour-sep">a</span>
                    <input
                      type="time"
                      className="admin-input admin-time-input"
                      value={row.close_time}
                      disabled={row.is_closed}
                      onChange={(e) =>
                        handleHourChange(
                          row.day_of_week,
                          'close_time',
                          e.target.value
                        )
                      }
                      aria-label={`Hora de cierre ${row.label}`}
                    />
                  </div>
                </div>
              ))}
            </div>
          </form>
        </>
      )}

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
                {editingMedia ? 'Editar elemento' : 'Agregar foto o video'}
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

            <form className="admin-form" onSubmit={handleMediaSubmit}>
              <div className="admin-form-grid">
                <div className="admin-field">
                  <label htmlFor="loc-title" className="admin-label">
                    Título (opcional)
                  </label>
                  <input
                    id="loc-title"
                    name="title"
                    type="text"
                    className="admin-input"
                    value={form.title}
                    onChange={handleFieldChange}
                    placeholder="Ej. Área de examen visual"
                    autoFocus
                  />
                </div>

                <div className="admin-field">
                  <label htmlFor="loc-order" className="admin-label">
                    Orden de aparición
                  </label>
                  <input
                    id="loc-order"
                    name="sort_order"
                    type="number"
                    min="0"
                    className="admin-input"
                    value={form.sort_order}
                    onChange={handleFieldChange}
                  />
                </div>

                <div className="admin-field">
                  <label htmlFor="loc-type" className="admin-label">
                    Tipo de archivo
                  </label>
                  <select
                    id="loc-type"
                    name="media_type"
                    className="admin-input"
                    value={form.media_type}
                    onChange={handleFieldChange}
                  >
                    <option value="image">Foto</option>
                    <option value="video">Video</option>
                  </select>
                </div>

                <div className="admin-field">
                  <label className="admin-label">Visibilidad</label>
                  <label className="admin-check-label">
                    <input
                      type="checkbox"
                      name="is_active"
                      checked={form.is_active}
                      onChange={handleFieldChange}
                    />
                    <span>Mostrar en página Local</span>
                  </label>
                </div>
              </div>

              <div className="admin-field">
                <label className="admin-label">
                  Archivo {editingMedia ? '(opcional si no cambias)' : '*'}
                </label>
                <label className="admin-file-drop">
                  {form.media_type === 'video' ? (
                    <Film size={18} strokeWidth={1.9} />
                  ) : (
                    <Upload size={18} strokeWidth={1.9} />
                  )}
                  <span>
                    {mediaFile ? mediaFile.name : 'Seleccionar foto o video'}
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
                    {form.media_type === 'video' ? (
                      <video
                        src={mediaPreview}
                        controls
                        playsInline
                        style={{
                          maxHeight: '180px',
                          maxWidth: '100%',
                          borderRadius: '10px',
                        }}
                      />
                    ) : (
                      <img src={mediaPreview} alt="Vista previa" />
                    )}
                  </div>
                )}
              </div>

              <div className="admin-modal-actions">
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={closeModal}
                  disabled={savingMedia}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={savingMedia}
                >
                  {savingMedia ? 'Guardando...' : 'Guardar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {mediaToDelete && (
        <div
          className="admin-modal-overlay"
          role="dialog"
          aria-modal="true"
          onClick={() => !deletingMedia && setMediaToDelete(null)}
        >
          <div
            className="admin-modal admin-confirm-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="admin-confirm-icon">
              <AlertTriangle size={24} strokeWidth={2} />
            </div>

            <h2 className="admin-confirm-title">¿Eliminar elemento?</h2>
            <p className="admin-confirm-text">
              Vas a eliminar{' '}
              <strong>"{mediaToDelete.title || 'este archivo del local'}"</strong>.
              Esta acción no se puede deshacer.
            </p>

            <div className="admin-confirm-actions">
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setMediaToDelete(null)}
                disabled={deletingMedia}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="btn admin-btn-danger"
                onClick={confirmDeleteMedia}
                disabled={deletingMedia}
              >
                {deletingMedia ? 'Eliminando...' : 'Sí, eliminar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default function AdminOptometrist() {
  const [activeTab, setActiveTab] = useState('optometrist'); // 'optometrist' | 'location'

  const [profiles, setProfiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingProfile, setEditingProfile] = useState(null);
  const [form, setForm] = useState(INITIAL_OPT_FORM);
  const [mediaFile, setMediaFile] = useState(null);
  const [mediaPreview, setMediaPreview] = useState('');
  const [saving, setSaving] = useState(false);

  const [profileToDelete, setProfileToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadProfiles = useCallback(async () => {
    setLoading(true);
    setError('');
    const { data, error: fetchErr } = await supabase
      .from('optometrists')
      .select('*')
      .order('created_at', { ascending: false });

    if (fetchErr) {
      setError('No se pudo cargar la información del optometrista.');
    } else {
      setProfiles(data || []);
    }
    setLoading(false);
  }, []);

  const closeModal = useCallback(() => {
    if (saving) return;
    if (mediaPreview && mediaFile) {
      URL.revokeObjectURL(mediaPreview);
    }
    setModalOpen(false);
    setEditingProfile(null);
    setForm(INITIAL_OPT_FORM);
    setMediaFile(null);
    setMediaPreview('');
  }, [saving, mediaPreview, mediaFile]);

  useEffect(() => {
    let cancelled = false;

    supabase
      .from('optometrists')
      .select('*')
      .order('created_at', { ascending: false })
      .then(({ data, error: fetchErr }) => {
        if (cancelled) return;

        if (fetchErr) {
          setError('No se pudo cargar la información del optometrista.');
        } else {
          setProfiles(data || []);
        }
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!modalOpen && !profileToDelete) return;

    const handleKeyDown = (e) => {
      if (e.key !== 'Escape') return;
      if (profileToDelete && !deleting) setProfileToDelete(null);
      if (modalOpen && !saving) closeModal();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [modalOpen, profileToDelete, saving, deleting, closeModal]);

  const openCreateModal = () => {
    setEditingProfile(null);
    setForm(INITIAL_OPT_FORM);
    setMediaFile(null);
    setMediaPreview('');
    setError('');
    setModalOpen(true);
  };

  const openEditModal = (profile) => {
    setEditingProfile(profile);
    setForm({
      name: profile.name || '',
      specialty: profile.specialty || '',
      bio: profile.bio || '',
      credentials: profile.credentials || '',
      media_type: profile.media_type === 'video' ? 'video' : 'image',
      is_active: Boolean(profile.is_active),
    });
    setMediaFile(null);
    setMediaPreview(profile.media_url || '');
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
    const detectedType = file.type.startsWith('video/') ? 'video' : 'image';
    setMediaFile(file);
    setMediaPreview(URL.createObjectURL(file));
    setForm((prev) => ({ ...prev, media_type: detectedType }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmedName = form.name.trim();
    if (!trimmedName) return;

    setSaving(true);
    setError('');

    try {
      let mediaUrl = editingProfile?.media_url || null;

      if (mediaFile) {
        if (editingProfile?.media_url) {
          await deleteMediaByUrl(editingProfile.media_url);
        }
        mediaUrl = await uploadMedia(mediaFile, 'optometrists');
      }

      const payload = {
        name: trimmedName,
        specialty: form.specialty.trim() || null,
        bio: form.bio.trim() || null,
        credentials: form.credentials.trim() || null,
        media_url: mediaUrl,
        media_type: form.media_type === 'video' ? 'video' : 'image',
        is_active: form.is_active,
      };

      if (editingProfile) {
        const { error: updErr } = await supabase
          .from('optometrists')
          .update(payload)
          .eq('id', editingProfile.id);
        if (updErr) throw updErr;
      } else {
        const { error: insErr } = await supabase
          .from('optometrists')
          .insert([payload]);
        if (insErr) throw insErr;
      }

      closeModal();
      await loadProfiles();
    } catch (err) {
      setError(err.message || 'No se pudo guardar el perfil.');
    } finally {
      setSaving(false);
    }
  };

  const confirmDeleteProfile = async () => {
    if (!profileToDelete) return;
    setDeleting(true);
    setError('');

    try {
      if (profileToDelete.media_url) {
        await deleteMediaByUrl(profileToDelete.media_url);
      }

      const { error: delErr } = await supabase
        .from('optometrists')
        .delete()
        .eq('id', profileToDelete.id);
      if (delErr) throw delErr;

      setProfiles((prev) => prev.filter((p) => p.id !== profileToDelete.id));
      setProfileToDelete(null);
    } catch {
      setError('No se pudo eliminar el registro.');
    } finally {
      setDeleting(false);
    }
  };

  const headerTitle =
    activeTab === 'location' ? 'Local y Horarios' : 'Optometrista';

  const headerDesc =
    activeTab === 'location'
      ? 'Administra las fotos o videos del local y los horarios de atención.'
      : 'Administra el perfil, especialidad, credenciales y foto o video del especialista.';

  return (
    <div className="admin-section">
      {/* Encabezado dinámico según la pestaña activa */}
      <div className="admin-section-header">
        <div>
          <h1 className="admin-page-title">{headerTitle}</h1>
          <p className="admin-page-desc">{headerDesc}</p>
        </div>
      </div>

      {/* Pestañas superiores: Optometrista / Local y Horarios */}
      <div
        className="admin-tabs"
        role="tablist"
        aria-label="Secciones de optometrista y local"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'optometrist'}
          className={`admin-tab-btn ${activeTab === 'optometrist' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('optometrist')}
        >
          <Stethoscope size={16} />
          <span>Optometrista</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'location'}
          className={`admin-tab-btn ${activeTab === 'location' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('location')}
        >
          <MapPin size={16} />
          <span>Local y Horarios</span>
        </button>
      </div>

      {activeTab === 'location' ? (
        <LocalAndHoursTab />
      ) : (
        <>
          {/* Botón de agregar debajo de las pestañas */}
          <div className="admin-subaction-row">
            <button
              type="button"
              className="btn btn-primary"
              onClick={openCreateModal}
            >
              <Plus size={18} strokeWidth={2} />
              <span>Nuevo perfil</span>
            </button>
          </div>

          {error && <div className="admin-error">{error}</div>}

          {loading ? (
            <div className="admin-empty-box">Cargando perfiles...</div>
          ) : profiles.length === 0 ? (
            <div className="admin-empty-box">
              No hay perfiles de optometrista registrados todavía.
            </div>
          ) : (
            <div className="admin-products-grid">
              {profiles.map((profile) => (
                <article key={profile.id} className="admin-product-card">
                  <div className="admin-product-media">
                    {profile.media_url ? (
                      profile.media_type === 'video' ? (
                        <video
                          src={profile.media_url}
                          controls
                          playsInline
                          preload="metadata"
                          className="admin-product-img"
                        />
                      ) : (
                        <img
                          src={profile.media_url}
                          alt={profile.name}
                          className="admin-product-img"
                        />
                      )
                    ) : (
                      <div className="admin-product-noimg">Sin archivo multimedia</div>
                    )}

                    <div className="admin-product-badges">
                      <span
                        className={`admin-badge ${
                          profile.is_active ? 'is-success' : 'is-muted'
                        }`}
                      >
                        {profile.is_active ? 'Activo' : 'Oculto'}
                      </span>
                      <span className="admin-badge is-gold">
                        {profile.media_type === 'video' ? 'Video' : 'Imagen'}
                      </span>
                    </div>
                  </div>

                  <div className="admin-product-body">
                    {profile.specialty && (
                      <span className="admin-product-brand">
                        {profile.specialty}
                      </span>
                    )}
                    <h2 className="admin-product-title">{profile.name}</h2>
                    {profile.credentials && (
                      <p className="admin-product-meta">{profile.credentials}</p>
                    )}
                    {profile.bio && (
                      <p className="admin-product-meta">{profile.bio}</p>
                    )}

                    <div className="admin-product-actions">
                      <button
                        type="button"
                        className="admin-icon-btn"
                        onClick={() => openEditModal(profile)}
                        aria-label={`Editar ${profile.name}`}
                      >
                        <Pencil size={16} strokeWidth={2} />
                      </button>
                      <button
                        type="button"
                        className="admin-icon-btn is-danger"
                        onClick={() => setProfileToDelete(profile)}
                        aria-label={`Eliminar ${profile.name}`}
                      >
                        <Trash2 size={16} strokeWidth={2} />
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      )}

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
                {editingProfile ? 'Editar perfil' : 'Nuevo perfil'}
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
                  <label htmlFor="opt-name" className="admin-label">
                    Nombre completo *
                  </label>
                  <input
                    id="opt-name"
                    name="name"
                    type="text"
                    className="admin-input"
                    value={form.name}
                    onChange={handleFieldChange}
                    placeholder="Ej. Lic. Carlos Méndez"
                    required
                    autoFocus
                  />
                </div>

                <div className="admin-field">
                  <label htmlFor="opt-specialty" className="admin-label">
                    Especialidad
                  </label>
                  <input
                    id="opt-specialty"
                    name="specialty"
                    type="text"
                    className="admin-input"
                    value={form.specialty}
                    onChange={handleFieldChange}
                    placeholder="Ej. Optometría Clínica y Contactología"
                  />
                </div>

                <div className="admin-field admin-field-full">
                  <label htmlFor="opt-credentials" className="admin-label">
                    Títulos / Certificaciones
                  </label>
                  <input
                    id="opt-credentials"
                    name="credentials"
                    type="text"
                    className="admin-input"
                    value={form.credentials}
                    onChange={handleFieldChange}
                    placeholder="Ej. Licenciado en Optometría · JVPM activo"
                  />
                </div>

                <div className="admin-field">
                  <label htmlFor="opt-media-type" className="admin-label">
                    Tipo de archivo
                  </label>
                  <select
                    id="opt-media-type"
                    name="media_type"
                    className="admin-input"
                    value={form.media_type}
                    onChange={handleFieldChange}
                  >
                    <option value="image">Imagen</option>
                    <option value="video">Video</option>
                  </select>
                </div>

                <div className="admin-field">
                  <label className="admin-label">Estado</label>
                  <label className="admin-check-label">
                    <input
                      type="checkbox"
                      name="is_active"
                      checked={form.is_active}
                      onChange={handleFieldChange}
                    />
                    <span>Visible en la página pública</span>
                  </label>
                </div>

                <div className="admin-field admin-field-full">
                  <label htmlFor="opt-bio" className="admin-label">
                    Biografía / Experiencia
                  </label>
                  <textarea
                    id="opt-bio"
                    name="bio"
                    rows={3}
                    className="admin-input admin-textarea"
                    value={form.bio}
                    onChange={handleFieldChange}
                    placeholder="Describe su trayectoria, enfoque en exámenes visuales y atención..."
                  />
                </div>
              </div>

              <div className="admin-field">
                <label className="admin-label">Foto o video del especialista</label>
                <label className="admin-file-drop">
                  {form.media_type === 'video' ? (
                    <Film size={18} strokeWidth={1.9} />
                  ) : (
                    <Upload size={18} strokeWidth={1.9} />
                  )}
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
                    {form.media_type === 'video' ? (
                      <video
                        src={mediaPreview}
                        controls
                        playsInline
                        style={{
                          maxHeight: '180px',
                          maxWidth: '100%',
                          borderRadius: '10px',
                        }}
                      />
                    ) : (
                      <img src={mediaPreview} alt="Vista previa" />
                    )}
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
                  {saving ? 'Guardando...' : 'Guardar perfil'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {profileToDelete && (
        <div
          className="admin-modal-overlay"
          role="dialog"
          aria-modal="true"
          onClick={() => !deleting && setProfileToDelete(null)}
        >
          <div
            className="admin-modal admin-confirm-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="admin-confirm-icon">
              <AlertTriangle size={24} strokeWidth={2} />
            </div>

            <h2 className="admin-confirm-title">¿Eliminar perfil?</h2>
            <p className="admin-confirm-text">
              Vas a eliminar el perfil de <strong>"{profileToDelete.name}"</strong>.
              Esta acción no se puede deshacer.
            </p>

            <div className="admin-confirm-actions">
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setProfileToDelete(null)}
                disabled={deleting}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="btn admin-btn-danger"
                onClick={confirmDeleteProfile}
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