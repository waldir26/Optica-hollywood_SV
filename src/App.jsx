import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ThemeProvider, useTheme } from './context/ThemeContext';
import Navbar from './components/Navbar';

function HomePlaceholder() {
  return (
    <>
      <Navbar />
      <main id="inicio" className="container" style={{ paddingTop: '48px' }}>
        <h1>Hollywood Óptica</h1>
        <p style={{ color: 'var(--text-secondary)', marginTop: '12px' }}>
          Navbar flotante listo. Prueba cambiar el tema arriba a la derecha.
        </p>
      </main>
    </>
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