import { BrowserRouter, Routes, Route, Outlet } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider } from './context/AuthContext';
import Navbar from './components/Navbar';
import MobileDock from './components/MobileDock';
import ProtectedRoute from './components/ProtectedRoute';
import Home from './pages/Home';
import Catalog from './pages/Catalog';
import Promotions from './pages/Promotions';
import Optometrist from './pages/Optometrist';
import Location from './pages/Location';
import AdminLogin from './pages/admin/AdminLogin';
import AdminLayout from './pages/admin/AdminLayout';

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

function AdminPlaceholder({ title, desc }) {
  return (
    <div>
      <h1 className="admin-page-title">{title}</h1>
      <p className="admin-page-desc">{desc}</p>
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route element={<PublicLayout />}>
              <Route path="/" element={<Home />} />
              <Route path="/catalogo" element={<Catalog />} />
              <Route path="/promociones" element={<Promotions />} />
              <Route path="/optometrista" element={<Optometrist />} />
              <Route path="/local" element={<Location />} />
            </Route>

            <Route path="/admin/login" element={<AdminLogin />} />

            <Route element={<ProtectedRoute />}>
              <Route path="/admin" element={<AdminLayout />}>
                <Route
                  index
                  element={
                    <AdminPlaceholder
                      title="Resumen"
                      desc="Bienvenido al panel de Hollywood Óptica."
                    />
                  }
                />
                <Route
                  path="productos"
                  element={
                    <AdminPlaceholder
                      title="Productos"
                      desc="Gestión del catálogo e imágenes multi-ángulo."
                    />
                  }
                />
                <Route
                  path="catalogos"
                  element={
                    <AdminPlaceholder
                      title="Marcas, Categorías y Tipos de Aro"
                      desc="Administra las listas base para tus productos."
                    />
                  }
                />
                <Route
                  path="promociones"
                  element={
                    <AdminPlaceholder
                      title="Promociones"
                      desc="Publica y gestiona ofertas vigentes."
                    />
                  }
                />
                <Route
                  path="optometrista"
                  element={
                    <AdminPlaceholder
                      title="Optometrista"
                      desc="Edita el perfil y credenciales del especialista."
                    />
                  }
                />
                <Route
                  path="local"
                  element={
                    <AdminPlaceholder
                      title="Local y Horarios"
                      desc="Gestiona la galería de fotos/videos y los horarios."
                    />
                  }
                />
                <Route
                  path="finanzas"
                  element={
                    <AdminPlaceholder
                      title="Finanzas"
                      desc="Control privado de ingresos y egresos."
                    />
                  }
                />
              </Route>
            </Route>
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}