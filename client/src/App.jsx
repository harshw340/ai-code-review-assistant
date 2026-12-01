import { Route, Routes, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext.jsx';
import Layout from './components/Layout.jsx';
import Loader from './components/Loader.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Projects from './pages/Projects.jsx';
import ProjectDetail from './pages/ProjectDetail.jsx';
import EditorPage from './pages/EditorPage.jsx';
import ReviewPage from './pages/ReviewPage.jsx';
import HistoryPage from './pages/HistoryPage.jsx';
import NotFound from './pages/NotFound.jsx';

function Protected() {
  const { user, initializing } = useAuth();
  if (initializing) return <Loader fullScreen text="Restoring your session..." />;
  if (!user) return <Navigate to="/login" replace />;
  return <Layout />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route element={<Protected />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/projects" element={<Projects />} />
        <Route path="/projects/:id" element={<ProjectDetail />} />
        <Route path="/projects/:id/editor" element={<EditorPage />} />
        <Route path="/reviews/:id" element={<ReviewPage />} />
        <Route path="/history" element={<HistoryPage />} />
      </Route>
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
