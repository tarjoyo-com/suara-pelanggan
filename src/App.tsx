import React, { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { Lock } from 'lucide-react';
import { AdminPanel } from './components/admin/AdminPanel';
import { CustomerSurvey, SurveyStage } from './components/CustomerSurvey';
import { ErrorBoundary } from './components/ErrorBoundary';
import { DEFAULT_QUESTIONS, DEFAULT_STORE_SETTING } from './data/defaultSurvey';
import { auth } from './lib/firebase';
import { fetchActiveQuestions, fetchStoreSetting } from './lib/surveyService';
import { StoreSetting, SurveyQuestion } from './types/survey';

type AppMode = 'survey' | 'admin';

function AppShell() {
  const [mode, setMode] = useState<AppMode>('survey');
  const [surveyStage, setSurveyStage] = useState<SurveyStage>('welcome');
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

  if (mode === 'admin') {
    return (
      <AdminPanel
        user={user}
        authReady={authReady}
        setting={setting}
        onSettingUpdated={setSetting}
        onQuestionsUpdated={loadPublicSurvey}
        onBackToSurvey={() => setMode('survey')}
      />
    );
  }

  const isFillingQuestions = surveyStage === 'questions';

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F8FA]">
      <CustomerSurvey
        questions={questions}
        setting={setting}
        loading={surveyLoading}
        onStageChange={setSurveyStage}
      />

      <footer className="py-6 px-5 sm:px-8 flex flex-wrap items-center justify-center gap-x-3 gap-y-2 text-xs text-[#64748B]">
        <span>
          © {new Date().getFullYear()} {setting.storeName} · Penjualan Laptop, Komputer &amp; Aksesoris
        </span>
        {!isFillingQuestions && (
          <>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => setMode('admin')}
              className="inline-flex items-center gap-1.5 font-medium text-[#475569] hover:text-[#0F172A] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Lock className="w-3 h-3" />
              Admin Toko
            </button>
          </>
        )}
      </footer>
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
