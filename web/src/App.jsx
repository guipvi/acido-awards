import { Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { useEffect } from 'react';
import { useAuth } from './context/AuthContext.jsx';
import { useLanguage } from './context/LanguageContext.jsx';
import Layout from './components/Layout.jsx';
import Login from './pages/Login.jsx';
import Stage1 from './pages/Stage1.jsx';
import Stage2 from './pages/Stage2.jsx';
import Stage3 from './pages/Stage3.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Categories from './pages/Categories.jsx';
import MockPanel from './pages/MockPanel.jsx';

function FullScreenMessage({ children }) {
  return (
    <div className="fullscreen-message">
      <div className="loader-card">
        <span className="spinner" />
        <p>{children}</p>
      </div>
    </div>
  );
}

function RequireAuth({ children }) {
  const { user, loading } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  useEffect(() => {
    if (!loading && !user) navigate('/', { replace: true });
  }, [loading, user, navigate]);
  if (loading) return <FullScreenMessage>{t('Carregando...')}</FullScreenMessage>;
  if (!user) return null;
  return children;
}

function HomeRedirect() {
  const { user, loading, homeRoute } = useAuth();
  const { t } = useLanguage();
  if (loading) return <FullScreenMessage>{t('Carregando...')}</FullScreenMessage>;
  if (user) return <Navigate to={homeRoute || '/dashboard'} replace />;
  return <Login />;
}

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<HomeRedirect />} />
        <Route path="/mock" element={<MockPanel />} />
        <Route
          path="/etapa1"
          element={
            <RequireAuth>
              <Stage1 />
            </RequireAuth>
          }
        />
        <Route
          path="/etapa2"
          element={
            <RequireAuth>
              <Stage2 />
            </RequireAuth>
          }
        />
        <Route
          path="/etapa3"
          element={
            <RequireAuth>
              <Stage3 />
            </RequireAuth>
          }
        />
        <Route
          path="/dashboard"
          element={
            <RequireAuth>
              <Dashboard />
            </RequireAuth>
          }
        />
        <Route
          path="/categorias"
          element={
            <RequireAuth>
              <Categories />
            </RequireAuth>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
