import React, { useEffect, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import { ErrorBoundary } from './components/ErrorBoundary';
import { testConnection } from './firebase/config';
import { AdminPage } from './pages/AdminPage';
import { ClientPage } from './pages/ClientPage';

function isAdminPath(pathname: string): boolean {
  const normalized = pathname.replace(/\/+$/, '');
  return normalized === '/admin';
}

export default function App() {
  const [adminView, setAdminView] = useState<boolean>(() =>
    typeof window !== 'undefined' ? isAdminPath(window.location.pathname) : false
  );

  useEffect(() => {
    testConnection();
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setAdminView(isAdminPath(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigateTo = (path: '/' | '/admin') => {
    if (window.location.pathname !== path) {
      window.history.pushState({}, '', path);
    }
    setAdminView(path === '/admin');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        {adminView ? (
          <AdminPage onNavigateHome={() => navigateTo('/')} />
        ) : (
          <ClientPage onNavigateAdmin={() => navigateTo('/admin')} />
        )}
      </MotionConfig>
    </ErrorBoundary>
  );
}
