import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Outlet, useLocation } from 'react-router-dom';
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
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminCatalogs from './pages/admin/AdminCatalogs';
import AdminProducts from './pages/admin/AdminProducts';
import AdminPromotions from './pages/admin/AdminPromotions';
import AdminOptometrist from './pages/admin/AdminOptometrist';
import AdminLocation from './pages/admin/AdminLocation';
import AdminFinances from './pages/admin/AdminFinances';
import AdminAppointments from './pages/admin/AdminAppointments';

function ScrollToTop() {
  const { pathname, search } = useLocation();

  useEffect(() => {
    window.scrollTo({
      top: 0,
      left: 0,
      behavior: 'instant',
    });
  }, [pathname, search]);

  return null;
}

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

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <ScrollToTop />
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
                <Route index element={<AdminDashboard />} />
                <Route path="productos" element={<AdminProducts />} />
                <Route path="catalogos" element={<AdminCatalogs />} />
                <Route path="promociones" element={<AdminPromotions />} />
                <Route path="citas" element={<AdminAppointments />} />
                <Route path="optometrista" element={<AdminOptometrist />} />
                <Route path="local" element={<AdminLocation />} />
                <Route path="finanzas" element={<AdminFinances />} />
              </Route>
            </Route>
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}