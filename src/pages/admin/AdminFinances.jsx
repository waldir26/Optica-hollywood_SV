import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownCircle,
  ArrowUpCircle,
  Pencil,
  Plus,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';

const todayISO = () => new Date().toISOString().slice(0, 10);

const INITIAL_FORM = {
  type: 'income',
  amount: '',
  category: '',
  concept: '',
  payment_method: 'efectivo',
  movement_date: todayISO(),
};

function formatMoney(value) {
  const num = Number(value) || 0;
  return `$${num.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export default function AdminFinances() {
  const [transactions, setTransactions] = useState([]);
  const [filterType, setFilterType] = useState('all'); // 'all' | 'income' | 'expense'
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Modal crear / editar
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [saving, setSaving] = useState(false);

  // Modal confirmar eliminación
  const [txToDelete, setTxToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadTransactions = useCallback(async () => {
    setLoading(true);
    setError('');

    const { data, error: fetchErr } = await supabase
      .from('cash_movements')
      .select('*')
      .order('movement_date', { ascending: false })
      .order('created_at', { ascending: false });

    if (fetchErr) {
      setError('No se pudieron cargar los movimientos financieros.');
    } else {
      setTransactions(data || []);
    }

    setLoading(false);
  }, []);

  const closeModal = useCallback(() => {
    if (saving) return;
    setModalOpen(false);
    setEditingTx(null);
    setForm({ ...INITIAL_FORM, movement_date: todayISO() });
  }, [saving]);

  useEffect(() => {
    let active = true;

    supabase
      .from('cash_movements')
      .select('*')
      .order('movement_date', { ascending: false })
      .order('created_at', { ascending: false })
      .then(({ data, error: fetchErr }) => {
        if (!active) return;
        if (fetchErr) {
          setError('No se pudieron cargar los movimientos financieros.');
        } else {
          setTransactions(data || []);
        }
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!modalOpen && !txToDelete) return;

    const handleKeyDown = (e) => {
      if (e.key !== 'Escape') return;
      if (txToDelete && !deleting) setTxToDelete(null);
      if (modalOpen && !saving) closeModal();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [modalOpen, txToDelete, saving, deleting, closeModal]);

  const summary = useMemo(() => {
    let income = 0;
    let expense = 0;

    for (const tx of transactions) {
      const val = Number(tx.amount) || 0;
      if (tx.type === 'expense') {
        expense += val;
      } else {
        income += val;
      }
    }

    return {
      income,
      expense,
      balance: income - expense,
    };
  }, [transactions]);

  const filteredTransactions = useMemo(() => {
    if (filterType === 'all') return transactions;
    return transactions.filter((tx) => tx.type === filterType);
  }, [transactions, filterType]);

  const openCreateModal = (presetType = 'income') => {
    setEditingTx(null);
    setForm({
      type: presetType,
      amount: '',
      category: '',
      concept: '',
      payment_method: 'efectivo',
      movement_date: todayISO(),
    });
    setError('');
    setModalOpen(true);
  };

  const openEditModal = (tx) => {
    setEditingTx(tx);
    setForm({
      type: tx.type === 'expense' ? 'expense' : 'income',
      amount: tx.amount !== null && tx.amount !== undefined ? String(tx.amount) : '',
      category: tx.category || '',
      concept: tx.concept || '',
      payment_method: tx.payment_method || 'efectivo',
      movement_date: tx.movement_date || todayISO(),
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
    const numericAmount = Number(form.amount);
    if (!form.amount || Number.isNaN(numericAmount) || numericAmount <= 0) {
      setError('Ingresa un monto válido mayor a 0.');
      return;
    }

    setSaving(true);
    setError('');

    try {
      const payload = {
        type: form.type === 'expense' ? 'expense' : 'income',
        amount: numericAmount,
        category: form.category.trim() || 'General',
        concept: form.concept.trim() || null,
        payment_method: form.payment_method || 'efectivo',
        movement_date: form.movement_date || todayISO(),
      };

      if (editingTx) {
        const { error: updErr } = await supabase
          .from('cash_movements')
          .update(payload)
          .eq('id', editingTx.id);
        if (updErr) throw updErr;
      } else {
        const { error: insErr } = await supabase
          .from('cash_movements')
          .insert([payload]);
        if (insErr) throw insErr;
      }

      closeModal();
      await loadTransactions();
    } catch (err) {
      setError(err.message || 'No se pudo guardar el movimiento.');
    } finally {
      setSaving(false);
    }
  };

  const confirmDeleteTx = async () => {
    if (!txToDelete) return;
    setDeleting(true);
    setError('');

    try {
      const { error: delErr } = await supabase
        .from('cash_movements')
        .delete()
        .eq('id', txToDelete.id);
      if (delErr) throw delErr;

      setTransactions((prev) => prev.filter((t) => t.id !== txToDelete.id));
      setTxToDelete(null);
    } catch {
      setError('No se pudo eliminar el movimiento.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="admin-section">
      <div className="admin-section-header">
        <div>
          <h1 className="admin-page-title">Finanzas</h1>
          <p className="admin-page-desc">
            Control privado de ingresos, egresos y balance de Hollywood Óptica.
          </p>
        </div>

        <button
          type="button"
          className="btn btn-primary"
          onClick={() => openCreateModal('income')}
        >
          <Plus size={18} strokeWidth={2} />
          <span>Nuevo movimiento</span>
        </button>
      </div>

      {/* Tarjetas de resumen */}
      <div className="admin-finance-kpis">
        <div className="admin-kpi-card">
          <div className="admin-kpi-top">
            <span className="admin-kpi-label">Ingresos</span>
            <ArrowUpCircle size={19} className="admin-kpi-income" />
          </div>
          <strong className="admin-kpi-value admin-kpi-income">
            {formatMoney(summary.income)}
          </strong>
        </div>

        <div className="admin-kpi-card">
          <div className="admin-kpi-top">
            <span className="admin-kpi-label">Egresos</span>
            <ArrowDownCircle size={19} className="admin-kpi-expense" />
          </div>
          <strong className="admin-kpi-value admin-kpi-expense">
            {formatMoney(summary.expense)}
          </strong>
        </div>

        <div className="admin-kpi-card">
          <div className="admin-kpi-top">
            <span className="admin-kpi-label">Balance neto</span>
            <Wallet size={19} className="admin-kpi-balance" />
          </div>
          <strong
            className={`admin-kpi-value ${
              summary.balance >= 0 ? 'admin-kpi-income' : 'admin-kpi-expense'
            }`}
          >
            {formatMoney(summary.balance)}
          </strong>
        </div>
      </div>

      {/* Filtros */}
      <div className="admin-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={filterType === 'all'}
          className={`admin-tab-btn ${filterType === 'all' ? 'is-active' : ''}`}
          onClick={() => setFilterType('all')}
        >
          Todos
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={filterType === 'income'}
          className={`admin-tab-btn ${filterType === 'income' ? 'is-active' : ''}`}
          onClick={() => setFilterType('income')}
        >
          Ingresos
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={filterType === 'expense'}
          className={`admin-tab-btn ${filterType === 'expense' ? 'is-active' : ''}`}
          onClick={() => setFilterType('expense')}
        >
          Egresos
        </button>
      </div>

      {error && <div className="admin-error">{error}</div>}

      {loading ? (
        <div className="admin-empty-box">Cargando movimientos...</div>
      ) : filteredTransactions.length === 0 ? (
        <div className="admin-empty-box">
          No hay movimientos registrados en esta vista.
        </div>
      ) : (
        <div className="admin-tx-list">
          {filteredTransactions.map((tx) => {
            const isExpense = tx.type === 'expense';

            return (
              <div key={tx.id} className="admin-item-card admin-tx-card">
                <div className="admin-item-info">
                  <span
                    className={`admin-tx-icon ${
                      isExpense ? 'is-expense' : 'is-income'
                    }`}
                  >
                    {isExpense ? (
                      <ArrowDownCircle size={18} />
                    ) : (
                      <ArrowUpCircle size={18} />
                    )}
                  </span>

                  <div className="admin-tx-text">
                    <span className="admin-item-name">
                      {tx.category || (isExpense ? 'Egreso' : 'Ingreso')}
                    </span>
                    <span className="admin-tx-sub">
                      {tx.movement_date || 'Sin fecha'}
                      {tx.payment_method ? ` · ${tx.payment_method}` : ''}
                      {tx.concept ? ` · ${tx.concept}` : ''}
                    </span>
                  </div>
                </div>

                <div className="admin-tx-right">
                  <span
                    className={`admin-tx-amount ${
                      isExpense ? 'is-expense' : 'is-income'
                    }`}
                  >
                    {isExpense ? '-' : '+'}
                    {formatMoney(tx.amount)}
                  </span>

                  <div className="admin-item-actions">
                    <button
                      type="button"
                      className="admin-icon-btn"
                      onClick={() => openEditModal(tx)}
                      aria-label="Editar movimiento"
                    >
                      <Pencil size={16} strokeWidth={2} />
                    </button>
                    <button
                      type="button"
                      className="admin-icon-btn is-danger"
                      onClick={() => setTxToDelete(tx)}
                      aria-label="Eliminar movimiento"
                    >
                      <Trash2 size={16} strokeWidth={2} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Crear / Editar Movimiento */}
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
                {editingTx ? 'Editar movimiento' : 'Nuevo movimiento'}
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
                  <label htmlFor="tx-type" className="admin-label">
                    Tipo
                  </label>
                  <select
                    id="tx-type"
                    name="type"
                    className="admin-input"
                    value={form.type}
                    onChange={handleFieldChange}
                  >
                    <option value="income">Ingreso</option>
                    <option value="expense">Egreso</option>
                  </select>
                </div>

                <div className="admin-field">
                  <label htmlFor="tx-amount" className="admin-label">
                    Monto ($) *
                  </label>
                  <input
                    id="tx-amount"
                    name="amount"
                    type="number"
                    step="0.01"
                    min="0.01"
                    className="admin-input"
                    value={form.amount}
                    onChange={handleFieldChange}
                    placeholder="0.00"
                    required
                    autoFocus
                  />
                </div>

                <div className="admin-field">
                  <label htmlFor="tx-category" className="admin-label">
                    Categoría
                  </label>
                  <input
                    id="tx-category"
                    name="category"
                    type="text"
                    className="admin-input"
                    value={form.category}
                    onChange={handleFieldChange}
                    placeholder="Ej. Venta de aro, Examen visual, Alquiler"
                  />
                </div>

                <div className="admin-field">
                  <label htmlFor="tx-date" className="admin-label">
                    Fecha
                  </label>
                  <input
                    id="tx-date"
                    name="movement_date"
                    type="date"
                    className="admin-input"
                    value={form.movement_date}
                    onChange={handleFieldChange}
                  />
                </div>

                <div className="admin-field">
                  <label htmlFor="tx-payment" className="admin-label">
                    Método de pago
                  </label>
                  <select
                    id="tx-payment"
                    name="payment_method"
                    className="admin-input"
                    value={form.payment_method}
                    onChange={handleFieldChange}
                  >
                    <option value="efectivo">Efectivo</option>
                    <option value="tarjeta">Tarjeta</option>
                    <option value="transferencia">Transferencia</option>
                  </select>
                </div>

                <div className="admin-field admin-field-full">
                  <label htmlFor="tx-concept" className="admin-label">
                    Concepto / Nota (opcional)
                  </label>
                  <textarea
                    id="tx-concept"
                    name="concept"
                    rows={2}
                    className="admin-input admin-textarea"
                    value={form.concept}
                    onChange={handleFieldChange}
                    placeholder="Detalles adicionales del movimiento..."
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
                  {saving ? 'Guardando...' : 'Guardar movimiento'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Confirmar Eliminación */}
      {txToDelete && (
        <div
          className="admin-modal-overlay"
          role="dialog"
          aria-modal="true"
          onClick={() => !deleting && setTxToDelete(null)}
        >
          <div
            className="admin-modal admin-confirm-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="admin-confirm-icon">
              <AlertTriangle size={24} strokeWidth={2} />
            </div>

            <h2 className="admin-confirm-title">¿Eliminar movimiento?</h2>
            <p className="admin-confirm-text">
              Vas a eliminar{' '}
              <strong>
                {txToDelete.category || 'este movimiento'} ({formatMoney(txToDelete.amount)})
              </strong>
              . Esta acción no se puede deshacer.
            </p>

            <div className="admin-confirm-actions">
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setTxToDelete(null)}
                disabled={deleting}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="btn admin-btn-danger"
                onClick={confirmDeleteTx}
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