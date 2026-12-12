import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Film,
  Pencil,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { deleteMediaByUrl, uploadMedia } from '../../lib/storage';

const INITIAL_FORM = {
  name: '',
  specialty: '',
  bio: '',
  credentials: '',
  media_type: 'image',
  is_active: true,
};

export default function AdminOptometrist() {
  const [profiles, setProfiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Modal crear / editar
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProfile, setEditingProfile] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [mediaFile, setMediaFile] = useState(null);
  const [mediaPreview, setMediaPreview] = useState('');
  const [saving, setSaving] = useState(false);

  // Modal confirmar eliminación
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
    setForm(INITIAL_FORM);
    setMediaFile(null);
    setMediaPreview('');
  }, [saving, mediaPreview, mediaFile]);

  useEffect(() => {
    let active = true;

    supabase
      .from('optometrists')
      .select('*')
      .order('created_at', { ascending: false })
      .then(({ data, error: fetchErr }) => {
        if (!active) return;
        if (fetchErr) {
          setError('No se pudo cargar la información del optometrista.');
        } else {
          setProfiles(data || []);
        }
        setLoading(false);
      });

    return () => {
      active = false;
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
    setForm(INITIAL_FORM);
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

  return (
    <div className="admin-section">
      <div className="admin-section-header">
        <div>
          <h1 className="admin-page-title">Optometrista</h1>
          <p className="admin-page-desc">
            Administra el perfil, especialidad, credenciales y foto o video del especialista.
          </p>
        </div>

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
                  <span className="admin-product-brand">{profile.specialty}</span>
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
                        style={{ maxHeight: '180px', maxWidth: '100%', borderRadius: '10px' }}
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

      {/* Modal Confirmar Eliminación */}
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