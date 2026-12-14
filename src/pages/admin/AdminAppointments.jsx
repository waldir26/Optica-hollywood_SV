import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  Pencil,
  Phone,
  Plus,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';

const VIEW_MODES = [
  { id: 'month', label: 'Mes' },
  { id: 'week', label: 'Semana' },
  { id: 'day', label: 'Día' },
];

const STATUS_OPTIONS = [
  { value: 'pendiente', label: 'Pendiente', badgeClass: 'is-muted' },
  { value: 'confirmada', label: 'Confirmada', badgeClass: 'is-gold' },
  { value: 'atendida', label: 'Atendida', badgeClass: 'is-success' },
  { value: 'cancelada', label: 'Cancelada', badgeClass: 'is-danger' },
];

const WEEKDAYS_SHORT = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

function pad2(n) {
  return String(n).padStart(2, '0');
}

function toIsoDate(dateObj) {
  return `${dateObj.getFullYear()}-${pad2(dateObj.getMonth() + 1)}-${pad2(
    dateObj.getDate()
  )}`;
}

function parseIsoDate(isoStr) {
  if (!isoStr) return new Date();
  const [y, m, d] = String(isoStr).split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

function normalizeTime(timeStr) {
  if (!timeStr) return '09:00';
  return String(timeStr).slice(0, 5);
}

function getMondayOfWeek(dateObj) {
  const d = new Date(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate());
  const day = d.getDay(); // 0 = Dom, 1 = Lun ... 6 = Sab
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return d;
}

function getMonthGridDays(referenceDate) {
  const year = referenceDate.getFullYear();
  const month = referenceDate.getMonth();
  const firstOfMonth = new Date(year, month, 1);
  const lastOfMonth = new Date(year, month + 1, 0);

  const gridStart = getMondayOfWeek(firstOfMonth);
  const gridEndSunday = new Date(lastOfMonth);
  const endDay = gridEndSunday.getDay();
  if (endDay !== 0) {
    gridEndSunday.setDate(gridEndSunday.getDate() + (7 - endDay));
  }

  const days = [];
  const cursor = new Date(gridStart);
  while (cursor <= gridEndSunday) {
    days.push({
      date: new Date(cursor),
      iso: toIsoDate(cursor),
      inMonth: cursor.getMonth() === month,
    });
    cursor.setDate(cursor.getDate() + 1);
  }
  return days;
}

function getWeekDays(referenceDate) {
  const monday = getMondayOfWeek(referenceDate);
  return Array.from({ length: 7 }, (_, idx) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + idx);
    return {
      date: d,
      iso: toIsoDate(d),
      label: WEEKDAYS_SHORT[idx],
    };
  });
}

function formatPeriodTitle(viewMode, currentDate) {
  const formatterMonthYear = new Intl.DateTimeFormat('es-SV', {
    month: 'long',
    year: 'numeric',
  });
  const formatterFullDay = new Intl.DateTimeFormat('es-SV', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  const formatterShortDay = new Intl.DateTimeFormat('es-SV', {
    day: 'numeric',
    month: 'short',
  });

  if (viewMode === 'month') {
    const raw = formatterMonthYear.format(currentDate);
    return raw.charAt(0).toUpperCase() + raw.slice(1);
  }

  if (viewMode === 'week') {
    const days = getWeekDays(currentDate);
    const startStr = formatterShortDay.format(days[0].date);
    const endStr = formatterShortDay.format(days[6].date);
    return `${startStr} – ${endStr}, ${days[6].date.getFullYear()}`;
  }

  const raw = formatterFullDay.format(currentDate);
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}

function getStatusMeta(status) {
  return (
    STATUS_OPTIONS.find((s) => s.value === status) || STATUS_OPTIONS[0]
  );
}

export default function AdminAppointments() {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [viewMode, setViewMode] = useState('month');
  const [currentDate, setCurrentDate] = useState(() => new Date());
  const [selectedIso, setSelectedIso] = useState(() => toIsoDate(new Date()));

  // Modal crear / editar
  const [modalOpen, setModalOpen] = useState(false);
  const [editingAppointment, setEditingAppointment] = useState(null);
  const [form, setForm] = useState({
    client_name: '',
    phone: '',
    service_type: 'Examen visual completo',
    appointment_date: toIsoDate(new Date()),
    appointment_time: '09:00',
    status: 'pendiente',
    notes: '',
  });
  const [saving, setSaving] = useState(false);

  // Modal eliminar
  const [appointmentToDelete, setAppointmentToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadAppointments = useCallback(async () => {
    setLoading(true);
    setError('');
    const { data, error: fetchErr } = await supabase
      .from('appointments')
      .select('*')
      .order('appointment_date', { ascending: true })
      .order('appointment_time', { ascending: true });

    if (fetchErr) {
      setError('No se pudieron cargar las citas.');
    } else {
      setAppointments(data || []);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    let active = true;

    supabase
      .from('appointments')
      .select('*')
      .order('appointment_date', { ascending: true })
      .order('appointment_time', { ascending: true })
      .then(({ data, error: fetchErr }) => {
        if (!active) return;
        if (fetchErr) {
          setError('No se pudieron cargar las citas.');
        } else {
          setAppointments(data || []);
        }
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const closeModal = useCallback(() => {
    if (saving) return;
    setModalOpen(false);
    setEditingAppointment(null);
  }, [saving]);

  useEffect(() => {
    if (!modalOpen && !appointmentToDelete) return;

    const handleKeyDown = (e) => {
      if (e.key !== 'Escape') return;
      if (appointmentToDelete && !deleting) setAppointmentToDelete(null);
      if (modalOpen && !saving) closeModal();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [modalOpen, appointmentToDelete, saving, deleting, closeModal]);

  const appointmentsByDate = useMemo(() => {
    const map = {};
    for (const item of appointments) {
      const key = item.appointment_date;
      if (!key) continue;
      if (!map[key]) map[key] = [];
      map[key].push(item);
    }
    return map;
  }, [appointments]);

  const todayIso = toIsoDate(new Date());
  const monthDays = useMemo(() => getMonthGridDays(currentDate), [currentDate]);
  const weekDays = useMemo(() => getWeekDays(currentDate), [currentDate]);
  const dayAppointments = appointmentsByDate[selectedIso] || [];

  const handleNavigatePeriod = (direction) => {
    const next = new Date(currentDate);
    if (viewMode === 'month') {
      next.setMonth(next.getMonth() + direction);
    } else if (viewMode === 'week') {
      next.setDate(next.getDate() + direction * 7);
    } else {
      next.setDate(next.getDate() + direction);
      setSelectedIso(toIsoDate(next));
    }
    setCurrentDate(next);
  };

  const handleGoToday = () => {
    const now = new Date();
    setCurrentDate(now);
    setSelectedIso(toIsoDate(now));
  };

  const handleSelectDay = (isoStr, switchToDay = false) => {
    setSelectedIso(isoStr);
    setCurrentDate(parseIsoDate(isoStr));
    if (switchToDay) {
      setViewMode('day');
    }
  };

  const openCreateModal = (defaultDate = selectedIso) => {
    setEditingAppointment(null);
    setForm({
      client_name: '',
      phone: '',
      service_type: 'Examen visual completo',
      appointment_date: defaultDate,
      appointment_time: '09:00',
      status: 'pendiente',
      notes: '',
    });
    setError('');
    setModalOpen(true);
  };

  const openEditModal = (appt) => {
    setEditingAppointment(appt);
    setForm({
      client_name: appt.client_name || '',
      phone: appt.phone || '',
      service_type: appt.service_type || 'Examen visual completo',
      appointment_date: appt.appointment_date || selectedIso,
      appointment_time: normalizeTime(appt.appointment_time),
      status: appt.status || 'pendiente',
      notes: appt.notes || '',
    });
    setError('');
    setModalOpen(true);
  };

  const handleFieldChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmedName = form.client_name.trim();
    const trimmedPhone = form.phone.trim();
    if (!trimmedName || !trimmedPhone || !form.appointment_date || !form.appointment_time) {
      return;
    }

    const timeFormatted = normalizeTime(form.appointment_time);

    // Evita choque de horario el mismo día en citas activas (no canceladas)
    if (form.status !== 'cancelada') {
      const conflict = appointments.find(
        (item) =>
          item.id !== editingAppointment?.id &&
          item.appointment_date === form.appointment_date &&
          normalizeTime(item.appointment_time) === timeFormatted &&
          item.status !== 'cancelada'
      );

      if (conflict) {
        setError(
          `Ya existe una cita agendada el ${form.appointment_date} a las ${timeFormatted} (${conflict.client_name}).`
        );
        return;
      }
    }

    setSaving(true);
    setError('');

    try {
      const payload = {
        client_name: trimmedName,
        phone: trimmedPhone,
        service_type: form.service_type.trim() || 'Examen visual completo',
        appointment_date: form.appointment_date,
        appointment_time: `${timeFormatted}:00`,
        status: form.status,
        notes: form.notes.trim() || null,
      };

      if (editingAppointment) {
        const { error: updErr } = await supabase
          .from('appointments')
          .update(payload)
          .eq('id', editingAppointment.id);
        if (updErr) throw updErr;
      } else {
        const { error: insErr } = await supabase
          .from('appointments')
          .insert([payload]);
        if (insErr) throw insErr;
      }

      setSelectedIso(form.appointment_date);
      setCurrentDate(parseIsoDate(form.appointment_date));
      closeModal();
      await loadAppointments();
    } catch (err) {
      setError(err.message || 'No se pudo guardar la cita.');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickStatusChange = async (apptId, newStatus) => {
    setError('');
    const { error: updErr } = await supabase
      .from('appointments')
      .update({ status: newStatus })
      .eq('id', apptId);

    if (updErr) {
      setError('No se pudo actualizar el estado de la cita.');
    } else {
      setAppointments((prev) =>
        prev.map((item) =>
          item.id === apptId ? { ...item, status: newStatus } : item
        )
      );
    }
  };

  const confirmDeleteAppointment = async () => {
    if (!appointmentToDelete) return;
    setDeleting(true);
    setError('');

    try {
      const { error: delErr } = await supabase
        .from('appointments')
        .delete()
        .eq('id', appointmentToDelete.id);
      if (delErr) throw delErr;

      setAppointments((prev) =>
        prev.filter((item) => item.id !== appointmentToDelete.id)
      );
      setAppointmentToDelete(null);
    } catch {
      setError('No se pudo eliminar la cita.');
    } finally {
      setDeleting(false);
    }
  };

  const renderAppointmentItem = (appt) => {
    const statusMeta = getStatusMeta(appt.status);
    return (
      <div key={appt.id} className="admin-agenda-event">
        <div className="admin-agenda-event-main">
          <div className="admin-agenda-event-top">
            <span className="admin-agenda-time">
              <Clock size={14} />
              {normalizeTime(appt.appointment_time)}
            </span>
            <span className={`admin-badge ${statusMeta.badgeClass}`}>
              {statusMeta.label}
            </span>
          </div>

          <h3 className="admin-agenda-client">
            <User size={15} />
            <span>{appt.client_name}</span>
          </h3>

          <p className="admin-product-meta">{appt.service_type}</p>

          <p className="admin-agenda-phone">
            <Phone size={13} />
            <span>{appt.phone}</span>
          </p>

          {appt.notes && (
            <p className="admin-agenda-notes">{appt.notes}</p>
          )}
        </div>

        <div className="admin-agenda-event-controls">
          <select
            aria-label={`Estado de cita de ${appt.client_name}`}
            className="admin-input admin-agenda-select"
            value={appt.status}
            onChange={(e) => handleQuickStatusChange(appt.id, e.target.value)}
          >
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <div className="admin-product-actions">
            <button
              type="button"
              className="admin-icon-btn"
              onClick={() => openEditModal(appt)}
              aria-label={`Editar cita de ${appt.client_name}`}
            >
              <Pencil size={15} strokeWidth={2} />
            </button>
            <button
              type="button"
              className="admin-icon-btn is-danger"
              onClick={() => setAppointmentToDelete(appt)}
              aria-label={`Eliminar cita de ${appt.client_name}`}
            >
              <Trash2 size={15} strokeWidth={2} />
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="admin-section">
      <div className="admin-section-header">
        <div>
          <h1 className="admin-page-title">Agenda de Citas</h1>
          <p className="admin-page-desc">
            Organiza exámenes visuales y consultas por mes, semana o día.
          </p>
        </div>

        <button
          type="button"
          className="btn btn-primary"
          onClick={() => openCreateModal(selectedIso)}
        >
          <Plus size={18} strokeWidth={2} />
          <span>Nueva cita</span>
        </button>
      </div>

      {error && <div className="admin-error">{error}</div>}

      {/* Barra de controles: Mes / Semana / Día + Navegación */}
      <div className="admin-agenda-toolbar">
        <div className="admin-agenda-view-switch" role="tablist" aria-label="Vista de agenda">
          {VIEW_MODES.map((mode) => (
            <button
              key={mode.id}
              type="button"
              role="tab"
              aria-selected={viewMode === mode.id}
              className={`admin-agenda-tab ${viewMode === mode.id ? 'is-active' : ''}`}
              onClick={() => setViewMode(mode.id)}
            >
              {mode.label}
            </button>
          ))}
        </div>

        <div className="admin-agenda-nav">
          <div className="admin-agenda-nav-controls">
            <button
              type="button"
              className="btn btn-outline admin-agenda-today-btn"
              onClick={handleGoToday}
            >
              Hoy
            </button>
            <button
              type="button"
              className="admin-icon-btn"
              onClick={() => handleNavigatePeriod(-1)}
              aria-label="Período anterior"
            >
              <ChevronLeft size={18} />
            </button>
            <button
              type="button"
              className="admin-icon-btn"
              onClick={() => handleNavigatePeriod(1)}
              aria-label="Período siguiente"
            >
              <ChevronRight size={18} />
            </button>
          </div>

          <h2 className="admin-agenda-period-title">
            {formatPeriodTitle(viewMode, currentDate)}
          </h2>
        </div>
      </div>

      {loading ? (
        <div className="admin-empty-box">Cargando agenda de citas...</div>
      ) : (
        <>
          {/* VISTA MES */}
          {viewMode === 'month' && (
            <div className="admin-agenda-month-wrap">
              <div className="admin-agenda-weekdays">
                {WEEKDAYS_SHORT.map((dayName) => (
                  <div key={dayName} className="admin-agenda-weekday">
                    {dayName}
                  </div>
                ))}
              </div>

              <div className="admin-agenda-month-grid">
                {monthDays.map(({ date, iso, inMonth }) => {
                  const list = appointmentsByDate[iso] || [];
                  const isToday = iso === todayIso;
                  const isSelected = iso === selectedIso;

                  return (
                    <button
                      key={iso}
                      type="button"
                      className={`admin-agenda-day-cell ${
                        !inMonth ? 'is-outside' : ''
                      } ${isToday ? 'is-today' : ''} ${
                        isSelected ? 'is-selected' : ''
                      }`}
                      onClick={() => handleSelectDay(iso, false)}
                      onDoubleClick={() => handleSelectDay(iso, true)}
                    >
                      <div className="admin-agenda-day-header">
                        <span className="admin-agenda-day-num">
                          {date.getDate()}
                        </span>
                        {list.length > 0 && (
                          <span className="admin-agenda-count-pill">
                            {list.length}
                          </span>
                        )}
                      </div>

                      <div className="admin-agenda-mini-list">
                        {list.slice(0, 3).map((appt) => (
                          <div key={appt.id} className="admin-agenda-mini-item">
                            <strong>{normalizeTime(appt.appointment_time)}</strong>{' '}
                            <span>{appt.client_name}</span>
                          </div>
                        ))}
                        {list.length > 3 && (
                          <div className="admin-agenda-more">
                            +{list.length - 3} más
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Detalle rápido del día seleccionado debajo del mes */}
              <div className="admin-agenda-day-panel">
                <div className="admin-agenda-panel-head">
                  <div>
                    <h3 className="admin-agenda-panel-title">
                      Citas del {selectedIso}
                    </h3>
                    <p className="admin-product-meta">
                      {dayAppointments.length}{' '}
                      {dayAppointments.length === 1 ? 'cita registrada' : 'citas registradas'}
                    </p>
                  </div>
                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={() => openCreateModal(selectedIso)}
                  >
                    <Plus size={16} />
                    <span>Agendar este día</span>
                  </button>
                </div>

                {dayAppointments.length === 0 ? (
                  <div className="admin-empty-box">
                    No hay citas programadas para esta fecha.
                  </div>
                ) : (
                  <div className="admin-agenda-events-list">
                    {dayAppointments.map(renderAppointmentItem)}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* VISTA SEMANA */}
          {viewMode === 'week' && (
            <div className="admin-agenda-week-grid">
              {weekDays.map(({ date, iso, label }) => {
                const list = appointmentsByDate[iso] || [];
                const isToday = iso === todayIso;
                const isSelected = iso === selectedIso;

                return (
                  <div
                    key={iso}
                    className={`admin-agenda-week-col ${
                      isToday ? 'is-today' : ''
                    } ${isSelected ? 'is-selected' : ''}`}
                  >
                    <div className="admin-agenda-week-col-head">
                      <button
                        type="button"
                        className="admin-agenda-week-date-btn"
                        onClick={() => handleSelectDay(iso, true)}
                      >
                        <span className="admin-agenda-week-name">{label}</span>
                        <strong className="admin-agenda-week-num">
                          {date.getDate()}
                        </strong>
                      </button>

                      <button
                        type="button"
                        className="admin-icon-btn"
                        onClick={() => openCreateModal(iso)}
                        aria-label={`Nueva cita el ${iso}`}
                        title="Nueva cita"
                      >
                        <Plus size={15} />
                      </button>
                    </div>

                    <div className="admin-agenda-week-body">
                      {list.length === 0 ? (
                        <p className="admin-agenda-empty-slot">Sin citas</p>
                      ) : (
                        list.map(renderAppointmentItem)
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* VISTA DÍA */}
          {viewMode === 'day' && (
            <div className="admin-agenda-day-panel">
              <div className="admin-agenda-panel-head">
                <div className="admin-agenda-day-heading">
                  <Calendar size={18} />
                  <div>
                    <h3 className="admin-agenda-panel-title">
                      {formatPeriodTitle('day', currentDate)}
                    </h3>
                    <p className="admin-product-meta">
                      {dayAppointments.length}{' '}
                      {dayAppointments.length === 1 ? 'cita en el día' : 'citas en el día'}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => openCreateModal(selectedIso)}
                >
                  <Plus size={16} />
                  <span>Agendar cita</span>
                </button>
              </div>

              {dayAppointments.length === 0 ? (
                <div className="admin-empty-box">
                  No hay citas agendadas para este día.
                </div>
              ) : (
                <div className="admin-agenda-events-list">
                  {dayAppointments.map(renderAppointmentItem)}
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* Modal Crear / Editar cita */}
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
                {editingAppointment ? 'Editar cita' : 'Nueva cita'}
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
                  <label htmlFor="appt-client" className="admin-label">
                    Nombre del paciente *
                  </label>
                  <input
                    id="appt-client"
                    name="client_name"
                    type="text"
                    className="admin-input"
                    value={form.client_name}
                    onChange={handleFieldChange}
                    placeholder="Ej. María Elena López"
                    required
                    autoFocus
                  />
                </div>

                <div className="admin-field">
                  <label htmlFor="appt-phone" className="admin-label">
                    Teléfono / WhatsApp *
                  </label>
                  <input
                    id="appt-phone"
                    name="phone"
                    type="tel"
                    className="admin-input"
                    value={form.phone}
                    onChange={handleFieldChange}
                    placeholder="Ej. 7000-0000"
                    required
                  />
                </div>

                <div className="admin-field">
                  <label htmlFor="appt-date" className="admin-label">
                    Fecha *
                  </label>
                  <input
                    id="appt-date"
                    name="appointment_date"
                    type="date"
                    className="admin-input"
                    value={form.appointment_date}
                    onChange={handleFieldChange}
                    required
                  />
                </div>

                <div className="admin-field">
                  <label htmlFor="appt-time" className="admin-label">
                    Hora *
                  </label>
                  <input
                    id="appt-time"
                    name="appointment_time"
                    type="time"
                    className="admin-input"
                    value={form.appointment_time}
                    onChange={handleFieldChange}
                    required
                  />
                </div>

                <div className="admin-field">
                  <label htmlFor="appt-service" className="admin-label">
                    Tipo de examen o consulta
                  </label>
                  <input
                    id="appt-service"
                    name="service_type"
                    type="text"
                    className="admin-input"
                    value={form.service_type}
                    onChange={handleFieldChange}
                    placeholder="Examen visual completo"
                  />
                </div>

                <div className="admin-field">
                  <label htmlFor="appt-status" className="admin-label">
                    Estado
                  </label>
                  <select
                    id="appt-status"
                    name="status"
                    className="admin-input"
                    value={form.status}
                    onChange={handleFieldChange}
                  >
                    {STATUS_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="admin-field admin-field-full">
                  <label htmlFor="appt-notes" className="admin-label">
                    Notas
                  </label>
                  <textarea
                    id="appt-notes"
                    name="notes"
                    rows={3}
                    className="admin-input admin-textarea"
                    value={form.notes}
                    onChange={handleFieldChange}
                    placeholder="Motivo de consulta, graduación previa, observaciones..."
                  />
                </div>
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
                  {saving ? 'Guardando...' : 'Guardar cita'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Confirmar Eliminación */}
      {appointmentToDelete && (
        <div
          className="admin-modal-overlay"
          role="dialog"
          aria-modal="true"
          onClick={() => !deleting && setAppointmentToDelete(null)}
        >
          <div
            className="admin-modal admin-confirm-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="admin-confirm-icon">
              <AlertTriangle size={24} strokeWidth={2} />
            </div>

            <h2 className="admin-confirm-title">¿Eliminar cita?</h2>
            <p className="admin-confirm-text">
              Vas a eliminar la cita de{' '}
              <strong>"{appointmentToDelete.client_name}"</strong> el{' '}
              <strong>{appointmentToDelete.appointment_date}</strong> a las{' '}
              <strong>{normalizeTime(appointmentToDelete.appointment_time)}</strong>.
            </p>

            <div className="admin-confirm-actions">
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setAppointmentToDelete(null)}
                disabled={deleting}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="btn admin-btn-danger"
                onClick={confirmDeleteAppointment}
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