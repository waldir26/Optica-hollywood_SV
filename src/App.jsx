import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ThemeProvider, useTheme } from './context/ThemeContext';

function HomePlaceholder() {
  const { theme, toggleTheme } = useTheme();
  return (
    <div className="container" style={{ paddingTop: '48px' }}>
      <h1>Hollywood Óptica</h1>
      <p style={{ color: 'var(--text-secondary)', margin: '12px 0 24px' }}>
        Base lista. Tema actual: <strong>{theme}</strong>
      </p>
      <button
        onClick={toggleTheme}
        style={{
          padding: '10px 18px',
          background: 'var(--gold-accent)',
          color: '#fff',
          borderRadius: '8px',
          fontWeight: 600,
        }}
      >
        Cambiar a modo {theme === 'light' ? 'oscuro' : 'claro'}
      </button>
    </div>
  );
}

function AdminPlaceholder() {
  return (
    <div className="container" style={{ paddingTop: '48px' }}>
      <h1>Panel Administrador</h1>
      <p style={{ color: 'var(--text-secondary)' }}>Próximamente en Fase 3.</p>
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<HomePlaceholder />} />
          <Route path="/admin/*" element={<AdminPlaceholder />} />
        </Routes>
      </BrowserRouter>
    </ThemeProvider>
  );
}