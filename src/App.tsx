import React, { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { AdminPanel } from './components/admin/AdminPanel';
import { CustomerSurvey } from './components/CustomerSurvey';
import { ErrorBoundary } from './components/ErrorBoundary';
import { DEFAULT_QUESTIONS, DEFAULT_STORE_SETTING } from './data/defaultSurvey';
import { auth } from './lib/firebase';
import { fetchActiveQuestions, fetchStoreSetting } from './lib/surveyService';
import { StoreSetting, SurveyQuestion } from './types/survey';

type AppMode = 'survey' | 'admin';

function isAdminRoute(): boolean {
  if (typeof window === 'undefined') return false;
  const hash = window.location.hash.toLowerCase();
  const params = new URLSearchParams(window.location.search);
  const path = window.location.pathname.toLowerCase();
  return (
    hash === '#admin' ||
    params.has('admin') ||
    path === '/admin' ||
    path === '/admin/'
  );
}

function AppShell() {
  const [mode, setMode] = useState<AppMode>(() => (isAdminRoute() ? 'admin' : 'survey'));
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [questions, setQuestions] = useState<SurveyQuestion[]>(DEFAULT_QUESTIONS);
  const [setting, setSetting] = useState<StoreSetting>(DEFAULT_STORE_SETTING);
  const [surveyLoading, setSurveyLoading] = useState(true);

  const loadPublicSurvey = useCallback(async () => {
    try {
      const [qRes, storeRes] = await Promise.all([
        fetchActiveQuestions(),
        fetchStoreSetting(),
      ]);
      setQuestions(qRes.questions);
      setSetting(storeRes);
    } finally {
      setSurveyLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    void loadPublicSurvey();
  }, [loadPublicSurvey]);

  useEffect(() => {
    const syncRoute = () => {
      setMode(isAdminRoute() ? 'admin' : 'survey');
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        setMode('admin');
        if (window.location.hash !== '#admin') {
          window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}#admin`);
        }
      }
    };
    window.addEventListener('hashchange', syncRoute);
    window.addEventListener('popstate', syncRoute);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('hashchange', syncRoute);
      window.removeEventListener('popstate', syncRoute);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const handleBackToSurvey = () => {
    setMode('survey');
    if (typeof window !== 'undefined' && isAdminRoute()) {
      const params = new URLSearchParams(window.location.search);
      params.delete('admin');
      const nextSearch = params.toString();
      const nextPath = window.location.pathname.toLowerCase().startsWith('/admin')
        ? '/'
        : window.location.pathname;
      window.history.replaceState(null, '', `${nextPath}${nextSearch ? `?${nextSearch}` : ''}`);
    }
  };

  if (mode === 'admin') {
    return (
      <AdminPanel
        user={user}
        authReady={authReady}
        setting={setting}
        onSettingUpdated={setSetting}
        onQuestionsUpdated={loadPublicSurvey}
        onBackToSurvey={handleBackToSurvey}
      />
    );
  }

  const handleOpenAdmin = () => {
    setMode('admin');
    if (typeof window !== 'undefined' && window.location.hash !== '#admin') {
      window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}#admin`);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F8FA]">
      <CustomerSurvey
        questions={questions}
        setting={setting}
        loading={surveyLoading}
        onOpenAdmin={handleOpenAdmin}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppShell />
    </ErrorBoundary>
  );
}
