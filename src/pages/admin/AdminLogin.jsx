import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ArrowLeft, Lock } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import '../../styles/Admin.css';

export default function AdminLogin() {
  const { session, signIn } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (session) {
    return <Navigate to="/admin" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      await signIn(email.trim(), password);
      navigate('/admin', { replace: true });
    } catch {
      setError('Correo o contraseña incorrectos. Verifica tus credenciales.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="admin-login-page">
      <div className="admin-login-card">
        <header className="admin-login-header">
          <p className="admin-eyebrow">Hollywood Óptica</p>
          <h1 className="admin-login-title">Panel Administrador</h1>
          <p className="admin-login-subtitle">
            Inicia sesión para gestionar el catálogo, promociones y el local.
          </p>
        </header>

        <form className="admin-form" onSubmit={handleSubmit}>
          {error && <div className="admin-error">{error}</div>}

          <div className="admin-field">
            <label htmlFor="admin-email" className="admin-label">
              Correo electrónico
            </label>
            <input
              id="admin-email"
              type="email"
              className="admin-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@hollywoodoptica.com"
              required
              autoComplete="email"
            />
          </div>

          <div className="admin-field">
            <label htmlFor="admin-password" className="admin-label">
              Contraseña
            </label>
            <input
              id="admin-password"
              type="password"
              className="admin-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              autoComplete="current-password"
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            disabled={submitting}
          >
            <Lock size={17} strokeWidth={2} />
            <span>{submitting ? 'Ingresando...' : 'Iniciar sesión'}</span>
          </button>
        </form>

        <div className="admin-login-footer">
          <Link to="/" className="admin-back-link">
            <ArrowLeft size={16} strokeWidth={2} />
            <span>Volver al sitio público</span>
          </Link>
        </div>
      </div>
    </section>
  );
}