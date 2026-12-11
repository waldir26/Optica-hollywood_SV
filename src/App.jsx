import { BrowserRouter, Routes, Route, Outlet } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import Navbar from './components/Navbar';
import MobileDock from './components/MobileDock';
import Home from './pages/Home';
import Catalog from './pages/Catalog';
import Promotions from './pages/Promotions';
import Optometrist from './pages/Optometrist';
import Location from './pages/Location';

function PublicLayout() {
  return (
    <>
      <Navbar />
      <main>
        <Outlet />
      </main>
      <MobileDock />
    </>
  );
}

function PagePlaceholder({ title }) {
  return (
    <div className="container" style={{ paddingTop: '48px' }}>
      <h1>{title}</h1>
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<PublicLayout />}>
            <Route path="/" element={<Home />} />
            <Route path="/catalogo" element={<Catalog />} />
            <Route path="/promociones" element={<Promotions />} />
            <Route path="/optometrista" element={<Optometrist />} />
            <Route path="/local" element={<Location />} />
          </Route>
          <Route path="/admin/*" element={<PagePlaceholder title="Panel Administrador" />} />
        </Routes>
      </BrowserRouter>
    </ThemeProvider>
  );
}