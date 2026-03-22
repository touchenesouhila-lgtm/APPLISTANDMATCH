import { createBrowserRouter, Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import type { UserRole } from '../types';

// Auth pages
import LoginPage from '../pages/auth/LoginPage';
import RegisterPage from '../pages/auth/RegisterPage';

// Layouts
import AdminLayout from '../components/layout/AdminLayout';
import EntrepriseLayout from '../components/layout/EntrepriseLayout';
import MonteurLayout from '../components/layout/MonteurLayout';

// Admin pages
import AdminDashboardPage from '../pages/admin/AdminDashboardPage';
import AdminMonteursPage from '../pages/admin/AdminMonteursPage';
import AdminMissionsPage from '../pages/admin/AdminMissionsPage';
import AdminFacturesPage from '../pages/admin/AdminFacturesPage';

// Entreprise pages
import EntrepriseProfilPage from '../pages/entreprise/EntrepriseProfilPage';
import EntrepriseMissionsPage from '../pages/entreprise/EntrepriseMissionsPage';
import EntrepriseMissionDetailPage from '../pages/entreprise/EntrepriseMissionDetailPage';
import EntrepriseMessageriePage from '../pages/entreprise/EntrepriseMessageriePage';

// Monteur pages
import MonteurProfilPage from '../pages/monteur/MonteurProfilPage';
import MonteurMissionsPage from '../pages/monteur/MonteurMissionsPage';
import MonteurCandidaturesPage from '../pages/monteur/MonteurCandidaturesPage';
import MonteurMessageriePage from '../pages/monteur/MonteurMessageriePage';

// ─── Guards ───────────────────────────────────────────────────

function RequireAuth() {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? <Outlet /> : <Navigate to="/login" replace />;
}

function RequireRole({ role }: { role: UserRole }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== role) return <Navigate to="/" replace />;
  return <Outlet />;
}

function RootRedirect() {
  const { user, isAuthenticated } = useAuth();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (user?.role === 'ADMIN') return <Navigate to="/admin/dashboard" replace />;
  if (user?.role === 'ENTREPRISE') return <Navigate to="/entreprise/missions" replace />;
  if (user?.role === 'MONTEUR') return <Navigate to="/monteur/profil" replace />;
  return <Navigate to="/login" replace />;
}

// ─── Router ───────────────────────────────────────────────────

export const router = createBrowserRouter([
  { path: '/', element: <RootRedirect /> },
  { path: '/login', element: <LoginPage /> },
  { path: '/register', element: <RegisterPage /> },

  // ─── Admin ────────────────────────────────────────────────
  {
    element: <RequireAuth />,
    children: [{
      element: <RequireRole role="ADMIN" />,
      children: [{
        path: '/admin',
        element: <AdminLayout />,
        children: [
          { index: true, element: <Navigate to="/admin/dashboard" replace /> },
          { path: 'dashboard', element: <AdminDashboardPage /> },
          { path: 'monteurs', element: <AdminMonteursPage /> },
          { path: 'missions', element: <AdminMissionsPage /> },
          { path: 'factures', element: <AdminFacturesPage /> },
        ],
      }],
    }],
  },

  // ─── Entreprise ───────────────────────────────────────────
  {
    element: <RequireAuth />,
    children: [{
      element: <RequireRole role="ENTREPRISE" />,
      children: [{
        path: '/entreprise',
        element: <EntrepriseLayout />,
        children: [
          { index: true, element: <Navigate to="/entreprise/missions" replace /> },
          { path: 'profil', element: <EntrepriseProfilPage /> },
          { path: 'missions', element: <EntrepriseMissionsPage /> },
          { path: 'missions/:id', element: <EntrepriseMissionDetailPage /> },
          { path: 'messagerie', element: <EntrepriseMessageriePage /> },
        ],
      }],
    }],
  },

  // ─── Monteur ──────────────────────────────────────────────
  {
    element: <RequireAuth />,
    children: [{
      element: <RequireRole role="MONTEUR" />,
      children: [{
        path: '/monteur',
        element: <MonteurLayout />,
        children: [
          { index: true, element: <Navigate to="/monteur/profil" replace /> },
          { path: 'profil', element: <MonteurProfilPage /> },
          { path: 'missions', element: <MonteurMissionsPage /> },
          { path: 'candidatures', element: <MonteurCandidaturesPage /> },
          { path: 'messagerie', element: <MonteurMessageriePage /> },
        ],
      }],
    }],
  },
]);
