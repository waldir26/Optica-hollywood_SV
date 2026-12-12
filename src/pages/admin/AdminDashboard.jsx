import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDownCircle,
  ArrowUpCircle,
  Clock,
  Glasses,
  Plus,
  Stethoscope,
  Tag,
  Wallet,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';

function formatMoney(value) {
  const num = Number(value) || 0;
  return `$${num.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export default function AdminDashboard() {
  const [stats, setStats] = useState({
    activeProducts: 0,
    totalProducts: 0,
    activePromotions: 0,
    brandsCount: 0,
    income: 0,
    expense: 0,
    balance: 0,
  });
  const [recentProducts, setRecentProducts] = useState([]);
  const [recentTransactions, setRecentTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    Promise.all([
      supabase
        .from('products')
        .select('id, name, price, is_active, created_at, brands(name)')
        .order('created_at', { ascending: false }),
      supabase.from('promotions').select('id, is_active'),
      supabase.from('brands').select('id', { count: 'exact', head: true }),
      supabase
        .from('financial_transactions')
        .select('id, type, amount, category, transaction_date, created_at')
        .order('transaction_date', { ascending: false })
        .order('created_at', { ascending: false }),
    ]).then(
      ([
        { data: productsData, error: prodErr },
        { data: promosData, error: promoErr },
        { count: brandsTotal, error: brandErr },
        { data: txData, error: txErr },
      ]) => {
        if (!active) return;

        if (prodErr || promoErr || brandErr || txErr) {
          setError('No se pudo cargar el resumen completo del panel.');
        } else {
          const allProducts = productsData || [];
          const activeProds = allProducts.filter((p) => p.is_active).length;
          const activePromos = (promosData || []).filter((p) => p.is_active).length;

          let income = 0;
          let expense = 0;
          for (const tx of txData || []) {
            const val = Number(tx.amount) || 0;
            if (tx.type === 'expense') expense += val;
            else income += val;
          }

          setStats({
            activeProducts: activeProds,
            totalProducts: allProducts.length,
            activePromotions: activePromos,
            brandsCount: brandsTotal || 0,
            income,
            expense,
            balance: income - expense,
          });

          setRecentProducts(allProducts.slice(0, 4));
          setRecentTransactions((txData || []).slice(0, 4));
        }

        setLoading(false);
      }
    );

    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="admin-section">
      <div className="admin-section-header">
        <div>
          <h1 className="admin-page-title">Resumen</h1>
          <p className="admin-page-desc">
            Vista general del catálogo, promociones y estado financiero de Hollywood Óptica.
          </p>
        </div>

        <Link to="/admin/productos" className="btn btn-primary">
          <Plus size={18} strokeWidth={2} />
          <span>Gestionar productos</span>
        </Link>
      </div>

      {error && <div className="admin-error">{error}</div>}

      {loading ? (
        <div className="admin-empty-box">Cargando métricas del panel...</div>
      ) : (
        <>
          {/* KPIs principales */}
          <div className="admin-dash-kpis">
            <Link to="/admin/productos" className="admin-kpi-card admin-kpi-link">
              <div className="admin-kpi-top">
                <span className="admin-kpi-label">Productos activos</span>
                <Glasses size={19} className="admin-kpi-balance" />
              </div>
              <strong className="admin-kpi-value">
                {stats.activeProducts}{' '}
                <span className="admin-kpi-sub">/ {stats.totalProducts}</span>
              </strong>
            </Link>

            <Link to="/admin/promociones" className="admin-kpi-card admin-kpi-link">
              <div className="admin-kpi-top">
                <span className="admin-kpi-label">Promociones activas</span>
                <Tag size={19} className="admin-kpi-balance" />
              </div>
              <strong className="admin-kpi-value">{stats.activePromotions}</strong>
            </Link>

            <Link to="/admin/catalogos" className="admin-kpi-card admin-kpi-link">
              <div className="admin-kpi-top">
                <span className="admin-kpi-label">Marcas registradas</span>
                <Glasses size={19} className="admin-kpi-balance" />
              </div>
              <strong className="admin-kpi-value">{stats.brandsCount}</strong>
            </Link>

            <Link to="/admin/finanzas" className="admin-kpi-card admin-kpi-link">
              <div className="admin-kpi-top">
                <span className="admin-kpi-label">Balance neto</span>
                <Wallet size={19} className="admin-kpi-balance" />
              </div>
              <strong
                className={`admin-kpi-value ${
                  stats.balance >= 0 ? 'admin-kpi-income' : 'admin-kpi-expense'
                }`}
              >
                {formatMoney(stats.balance)}
              </strong>
            </Link>
          </div>

          {/* Accesos directos */}
          <div className="admin-quick-actions">
            <Link to="/admin/productos" className="admin-quick-btn">
              <Glasses size={17} />
              <span>Catálogo de aros</span>
            </Link>
            <Link to="/admin/promociones" className="admin-quick-btn">
              <Tag size={17} />
              <span>Promociones</span>
            </Link>
            <Link to="/admin/optometrista" className="admin-quick-btn">
              <Stethoscope size={17} />
              <span>Optometrista</span>
            </Link>
            <Link to="/admin/local" className="admin-quick-btn">
              <Clock size={17} />
              <span>Local y Horarios</span>
            </Link>
            <Link to="/admin/finanzas" className="admin-quick-btn">
              <Wallet size={17} />
              <span>Registrar ingreso/egreso</span>
            </Link>
          </div>

          {/* Dos columnas: Productos recientes + Últimos movimientos */}
          <div className="admin-dash-grid">
            <section className="admin-dash-panel">
              <div className="admin-dash-panel-head">
                <h2 className="admin-subtitle">Productos recientes</h2>
                <Link to="/admin/productos" className="admin-dash-more">
                  Ver todos
                </Link>
              </div>

              {recentProducts.length === 0 ? (
                <p className="admin-product-meta">Aún no hay productos registrados.</p>
              ) : (
                <div className="admin-dash-list">
                  {recentProducts.map((prod) => (
                    <div key={prod.id} className="admin-dash-row">
                      <div>
                        <p className="admin-item-name">{prod.name}</p>
                        <span className="admin-tx-sub">
                          {prod.brands?.name || 'Sin marca'} ·{' '}
                          {prod.is_active ? 'Visible' : 'Oculto'}
                        </span>
                      </div>
                      <span className="admin-product-price">
                        {prod.price !== null && prod.price !== undefined
                          ? formatMoney(prod.price)
                          : 'WhatsApp'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="admin-dash-panel">
              <div className="admin-dash-panel-head">
                <h2 className="admin-subtitle">Últimos movimientos</h2>
                <Link to="/admin/finanzas" className="admin-dash-more">
                  Ir a finanzas
                </Link>
              </div>

              {recentTransactions.length === 0 ? (
                <p className="admin-product-meta">Aún no hay movimientos registrados.</p>
              ) : (
                <div className="admin-dash-list">
                  {recentTransactions.map((tx) => {
                    const isExpense = tx.type === 'expense';
                    return (
                      <div key={tx.id} className="admin-dash-row">
                        <div className="admin-item-info">
                          {isExpense ? (
                            <ArrowDownCircle size={17} className="admin-kpi-expense" />
                          ) : (
                            <ArrowUpCircle size={17} className="admin-kpi-income" />
                          )}
                          <div>
                            <p className="admin-item-name">
                              {tx.category || (isExpense ? 'Egreso' : 'Ingreso')}
                            </p>
                            <span className="admin-tx-sub">{tx.transaction_date}</span>
                          </div>
                        </div>
                        <span
                          className={`admin-tx-amount ${
                            isExpense ? 'is-expense' : 'is-income'
                          }`}
                        >
                          {isExpense ? '-' : '+'}
                          {formatMoney(tx.amount)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}