import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { ToastProvider } from './context/ToastContext.jsx';
import './index.css';

// BrowserRouter with the Vite base as basename: '/' in dev and production
// builds, '/arc' for sandbox preview builds served behind a path proxy.
const basename = import.meta.env.BASE_URL.replace(/\/$/, '') || undefined;
const Router = ({ children }) => (
  <BrowserRouter basename={basename}>{children}</BrowserRouter>
);

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Router>
      <ToastProvider>
        <AuthProvider>
          <App />
        </AuthProvider>
      </ToastProvider>
    </Router>
  </React.StrictMode>
);
