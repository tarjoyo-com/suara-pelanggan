import React, { useCallback, useEffect, useState } from 'react';
import { User, signInWithPopup, signOut } from 'firebase/auth';
import {
  ArrowLeft,
  BarChart3,
  Eye,
  EyeOff,
  FileText,
  KeyRound,
  ListChecks,
  Loader2,
  Lock,
  LogOut,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import {
  AdminSecurityConfig,
  fetchAdminSecurityConfig,
  isAdminPasswordUnlockedInSession,
  saveAdminPassword,
  setAdminPasswordUnlockedInSession,
  verifyAdminPassword,
} from '../../lib/adminPassword';
import { auth, googleProvider } from '../../lib/firebase';
import {
  checkIsUserAdmin,
  deleteQuestionAdmin,
  deleteResponseAdmin,
  fetchAllQuestionsAdmin,
  fetchResponsesAdmin,
  reorderQuestionsAdmin,
  saveQuestionAdmin,
  saveStoreSetting,
  seedDefaultQuestionsAdmin,
  seedSampleResponsesAdmin,
  toggleQuestionActiveAdmin,
} from '../../lib/surveyService';
import {
  FIELD_LIMITS,
  StoreSetting,
  SurveyQuestion,
  SurveyResponse,
} from '../../types/survey';
import { AnalyticsTab } from './AnalyticsTab';
import { QuestionsEditorTab } from './QuestionsEditorTab';
import { ResponsesTab } from './ResponsesTab';

interface AdminPanelProps {
  user: User | null;
  authReady: boolean;
  setting: StoreSetting;
  onSettingUpdated: (setting: StoreSetting) => void;
  onQuestionsUpdated: () => Promise<void>;
  onBackToSurvey: () => void;
}

type AdminTab = 'analytics' | 'responses' | 'questions' | 'security';

const TAB_META: Record<
  AdminTab,
  { label: string; title: string; subtitle: string; icon: typeof BarChart3 }
> = {
  analytics: {
    label: 'Laporan Analitik',
    title: 'Laporan Analitik Pemilik Toko',
    subtitle: 'Ringkasan kepuasan, kenyamanan, persepsi harga, kualitas, dan sumber pelanggan.',
    icon: BarChart3,
  },
  responses: {
    label: 'Hasil Jawaban',
    title: 'Daftar Hasil Jawaban Survei',
    subtitle: 'Telusuri nama, nomor WhatsApp, penilaian, dan saran pelanggan secara privat.',
    icon: FileText,
  },
  questions: {
    label: 'Kelola Pertanyaan',
    title: 'Editor Pertanyaan & Gambar',
    subtitle: 'Sesuaikan daftar pertanyaan, urutan tampil, gambar ilustrasi, serta teks sambutan.',
    icon: ListChecks,
  },
  security: {
    label: 'Password Admin',
    title: 'Keamanan & Password Admin Toko',
    subtitle: 'Kelola kata sandi tambahan untuk mengunci panel admin pada perangkat toko.',
    icon: KeyRound,
  },
};

export function AdminPanel({
  user,
  authReady,
  setting,
  onSettingUpdated,
  onQuestionsUpdated,
  onBackToSurvey,
}: AdminPanelProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('analytics');
  const [checkingAdmin, setCheckingAdmin] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Secondary store password state
  const [securityConfig, setSecurityConfig] = useState<AdminSecurityConfig | null>(null);
  const [pwLoading, setPwLoading] = useState(false);
  const [pwUnlocked, setPwUnlocked] = useState(false);

  // Password setup / unlock inputs
  const [pwInput, setPwInput] = useState('');
  const [pwConfirm, setPwConfirm] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [pwError, setPwError] = useState<string | null>(null);
  const [pwSubmitting, setPwSubmitting] = useState(false);
  const [wrongAttempts, setWrongAttempts] = useState(0);

  // Change password form (inside Security tab)
  const [oldPw, setOldPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [newPwConfirm, setNewPwConfirm] = useState('');
  const [changeMsg, setChangeMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [changingPw, setChangingPw] = useState(false);

  // Admin data state
  const [questions, setQuestions] = useState<SurveyQuestion[]>([]);
  const [isSeeded, setIsSeeded] = useState(false);
  const [responses, setResponses] = useState<SurveyResponse[]>([]);
  const [dataLoading, setDataLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [seedingSample, setSeedingSample] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);

  const loadAdminData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setDataLoading(true);
    setDataError(null);
    try {
      const [qRes, rRes] = await Promise.all([
        fetchAllQuestionsAdmin(),
        fetchResponsesAdmin(),
      ]);
      setQuestions(qRes.questions);
      setIsSeeded(qRes.isSeeded);
      setResponses(rRes);
    } catch {
      setDataError('Gagal memuat data admin. Silakan coba segarkan halaman.');
    } finally {
      setDataLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      setIsAdmin(false);
      setPwUnlocked(false);
      setSecurityConfig(null);
      return;
    }
    let cancelled = false;
    setCheckingAdmin(true);
    void checkIsUserAdmin(user.uid, user.email, user.emailVerified).then(async (ok) => {
      if (cancelled) return;
      setIsAdmin(ok);
      setCheckingAdmin(false);
      if (!ok) return;

      setPwLoading(true);
      try {
        const cfg = await fetchAdminSecurityConfig();
        if (cancelled) return;
        setSecurityConfig(cfg);
        if (cfg && isAdminPasswordUnlockedInSession(user.uid)) {
          setPwUnlocked(true);
          void loadAdminData();
        } else {
          setPwUnlocked(false);
        }
      } catch {
        if (!cancelled) {
          setPwError('Gagal memuat konfigurasi keamanan admin.');
        }
      } finally {
        if (!cancelled) setPwLoading(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [authReady, loadAdminData, user]);

  const handleGoogleSignIn = async () => {
    setLoginLoading(true);
    setLoginError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const code =
        err && typeof err === 'object' && 'code' in err && typeof err.code === 'string'
          ? err.code
          : '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        return;
      }
      if (code === 'auth/unauthorized-domain') {
        const host = window.location.hostname || 'domain ini';
        setLoginError(
          `Domain "${host}" belum diizinkan di Firebase Authentication (Authorized domains). Tambahkan domain tersebut di Firebase Console.`,
        );
      } else if (code === 'auth/popup-blocked') {
        setLoginError(
          'Pop-up login diblokir oleh browser. Izinkan pop-up untuk situs ini lalu klik tombol lagi.',
        );
      } else if (code === 'auth/operation-not-allowed') {
        setLoginError(
          'Metode login Google belum diaktifkan di Firebase Console (Authentication → Sign-in method).',
        );
      } else if (code === 'auth/network-request-failed') {
        setLoginError('Koneksi internet bermasalah. Periksa jaringan Anda lalu coba lagi.');
      } else {
        setLoginError(
          `Gagal masuk dengan Google${code ? ` (${code})` : ''}. Coba buka aplikasi di tab browser baru atau izinkan pop-up.`,
        );
      }
    } finally {
      setLoginLoading(false);
    }
  };

  const handleSignOut = async () => {
    if (user) {
      setAdminPasswordUnlockedInSession(user.uid, false);
    }
    await signOut(auth);
    setIsAdmin(false);
    setPwUnlocked(false);
    setResponses([]);
    setPwInput('');
    setPwConfirm('');
  };

  const handleLockPanel = () => {
    if (user) {
      setAdminPasswordUnlockedInSession(user.uid, false);
    }
    setPwUnlocked(false);
    setPwInput('');
    setPwError(null);
  };

  const handleCreateInitialPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (pwInput.length < FIELD_LIMITS.adminPasswordMin) {
      setPwError(`Password minimal ${FIELD_LIMITS.adminPasswordMin} karakter.`);
      return;
    }
    if (pwInput !== pwConfirm) {
      setPwError('Konfirmasi password tidak cocok.');
      return;
    }
    setPwSubmitting(true);
    setPwError(null);
    try {
      const savedCfg = await saveAdminPassword(pwInput);
      setSecurityConfig(savedCfg);
      setAdminPasswordUnlockedInSession(user.uid, true);
      setPwUnlocked(true);
      setPwInput('');
      setPwConfirm('');
      void loadAdminData();
    } catch {
      setPwError('Gagal menyimpan password admin. Silakan coba kembali.');
    } finally {
      setPwSubmitting(false);
    }
  };

  const handleUnlockWithPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !securityConfig) return;
    if (!pwInput) {
      setPwError('Masukkan password admin toko.');
      return;
    }
    setPwSubmitting(true);
    setPwError(null);
    try {
      const ok = await verifyAdminPassword(securityConfig, pwInput);
      if (ok) {
        setWrongAttempts(0);
        setAdminPasswordUnlockedInSession(user.uid, true);
        setPwUnlocked(true);
        setPwInput('');
        void loadAdminData();
      } else {
        const nextAttempts = wrongAttempts + 1;
        setWrongAttempts(nextAttempts);
        setPwError(
          nextAttempts >= 3
            ? `Password salah (${nextAttempts}x percobaan). Pastikan huruf besar/kecil sudah tepat.`
            : 'Password admin toko tidak sesuai.',
        );
      }
    } finally {
      setPwSubmitting(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!securityConfig) return;
    setChangeMsg(null);
    if (newPw.length < FIELD_LIMITS.adminPasswordMin) {
      setChangeMsg({
        type: 'err',
        text: `Password baru minimal ${FIELD_LIMITS.adminPasswordMin} karakter.`,
      });
      return;
    }
    if (newPw !== newPwConfirm) {
      setChangeMsg({ type: 'err', text: 'Konfirmasi password baru tidak cocok.' });
      return;
    }
    setChangingPw(true);
    try {
      const validOld = await verifyAdminPassword(securityConfig, oldPw);
      if (!validOld) {
        setChangeMsg({ type: 'err', text: 'Password saat ini salah.' });
        return;
      }
      const nextCfg = await saveAdminPassword(newPw);
      setSecurityConfig(nextCfg);
      setOldPw('');
      setNewPw('');
      setNewPwConfirm('');
      setChangeMsg({ type: 'ok', text: 'Password admin toko berhasil diperbarui.' });
    } catch {
      setChangeMsg({ type: 'err', text: 'Gagal memperbarui password. Silakan coba lagi.' });
    } finally {
      setChangingPw(false);
    }
  };

  const handleSeedDefaults = async () => {
    const saved = await seedDefaultQuestionsAdmin();
    setQuestions(saved);
    setIsSeeded(true);
    await onQuestionsUpdated();
  };

  const handleSaveQuestion = async (
    q: Omit<SurveyQuestion, 'id' | 'createdAt' | 'updatedAt'> & { id?: string },
    isCreate: boolean,
  ) => {
    await saveQuestionAdmin(q, isCreate);
    const qRes = await fetchAllQuestionsAdmin();
    setQuestions(qRes.questions);
    setIsSeeded(qRes.isSeeded);
    await onQuestionsUpdated();
  };

  const handleToggleActive = async (q: SurveyQuestion) => {
    await toggleQuestionActiveAdmin(q);
    const qRes = await fetchAllQuestionsAdmin();
    setQuestions(qRes.questions);
    await onQuestionsUpdated();
  };

  const handleDeleteQuestion = async (id: string) => {
    await deleteQuestionAdmin(id);
    const qRes = await fetchAllQuestionsAdmin();
    setQuestions(qRes.questions);
    await onQuestionsUpdated();
  };

  const handleReorderQuestions = async (ordered: SurveyQuestion[]) => {
    const normalized = ordered.map((q, idx) => ({ ...q, order: idx }));
    setQuestions(normalized);
    try {
      await reorderQuestionsAdmin(normalized.map((q) => q.id));
      await onQuestionsUpdated();
    } catch {
      const qRes = await fetchAllQuestionsAdmin();
      setQuestions(qRes.questions);
    }
  };

  const handleDeleteResponse = async (id: string) => {
    await deleteResponseAdmin(id);
    setResponses((prev) => prev.filter((r) => r.id !== id));
  };

  const handleLoadSample = async () => {
    setSeedingSample(true);
    try {
      await seedSampleResponsesAdmin();
      const next = await fetchResponsesAdmin();
      setResponses(next);
    } finally {
      setSeedingSample(false);
    }
  };

  const handleSaveSetting = async (next: Omit<StoreSetting, 'updatedAt'>) => {
    await saveStoreSetting(next);
    onSettingUpdated({ ...next, updatedAt: new Date() });
  };

  // Loading auth state
  if (!authReady || checkingAdmin || (isAdmin && pwLoading)) {
    return (
      <div className="min-h-screen bg-[#F6F8FA] flex items-center justify-center p-6">
        <div className="flex items-center gap-3 text-sm text-[#475569]">
          <Loader2 className="w-5 h-5 animate-spin text-[#1D4ED8]" />
          Memverifikasi akses admin...
        </div>
      </div>
    );
  }

  // Not signed in — Google Sign-In screen
  if (!user) {
    return (
      <div className="min-h-screen bg-[#F6F8FA] flex flex-col">
        <header className="px-6 py-4 border-b border-[#E2E8F0] bg-white flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={onBackToSurvey}
            className="font-display text-lg font-bold tracking-tight text-[#0F172A] cursor-pointer whitespace-nowrap shrink-0"
          >
            {setting.storeName}
          </button>
          <button
            type="button"
            onClick={onBackToSurvey}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#475569] hover:text-[#0F172A] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            Kembali ke Survei
          </button>
        </header>

        <main className="flex-1 flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#E2E8F0] rounded-2xl p-8 sm:p-10 text-center">
            <div className="w-12 h-12 rounded-xl bg-[#EFF6FF] text-[#1D4ED8] flex items-center justify-center mx-auto mb-5">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h1 className="font-display text-2xl font-bold text-[#0F172A] mb-2">
              Portal Admin Toko
            </h1>
            <p className="text-sm text-[#475569] leading-relaxed mb-7">
              Langkah 1 dari 2 — Masuk dengan akun Google pemilik {setting.storeName}, lalu
              masukkan password admin toko untuk membuka hasil survei.
            </p>
            <button
              type="button"
              onClick={() => void handleGoogleSignIn()}
              disabled={loginLoading}
              className="w-full inline-flex items-center justify-center gap-2.5 px-5 py-3 text-sm font-semibold text-white bg-[#0F172A] hover:bg-[#1E293B] rounded-xl transition-colors cursor-pointer disabled:opacity-60"
            >
              {loginLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Menghubungkan...
                </>
              ) : (
                'Masuk dengan Google'
              )}
            </button>
            {loginError && (
              <p className="mt-4 text-xs font-medium text-[#DC2626]" role="alert">
                {loginError}
              </p>
            )}
            <p className="mt-6 pt-5 border-t border-[#F1F5F9] text-xs text-[#64748B]">
              Dilindungi verifikasi akun Google &amp; password khusus admin toko.
            </p>
          </div>
        </main>
      </div>
    );
  }

  // Signed in, NOT authorized as admin
  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-[#F6F8FA] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-[#E2E8F0] rounded-2xl p-8 text-center">
          <div className="w-12 h-12 rounded-xl bg-red-50 text-[#DC2626] flex items-center justify-center mx-auto mb-5">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h1 className="font-display text-xl font-bold text-[#0F172A] mb-2">
            Akses Admin Ditolak
          </h1>
          <p className="text-sm text-[#475569] leading-relaxed mb-6">
            Akun <span className="font-medium text-[#0F172A]">{user.email}</span> tidak terdaftar
            sebagai admin {setting.storeName}. Hasil survei hanya dapat diakses oleh pemilik toko.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <button
              type="button"
              onClick={onBackToSurvey}
              className="px-4 py-2.5 text-sm font-medium text-[#0F172A] bg-[#F1F5F9] hover:bg-[#E2E8F0] rounded-xl cursor-pointer"
            >
              Kembali ke Survei
            </button>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="px-4 py-2.5 text-sm font-semibold text-white bg-[#0F172A] hover:bg-[#1E293B] rounded-xl cursor-pointer"
            >
              Keluar Akun
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Step 2: Admin Password Setup or Unlock Gate
  if (!pwUnlocked) {
    const isSetupMode = !securityConfig;

    return (
      <div className="min-h-screen bg-[#F6F8FA] flex flex-col">
        <header className="px-6 py-4 border-b border-[#E2E8F0] bg-white flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={onBackToSurvey}
            className="font-display text-lg font-bold tracking-tight text-[#0F172A] cursor-pointer whitespace-nowrap shrink-0"
          >
            {setting.storeName}
          </button>
          <button
            type="button"
            onClick={onBackToSurvey}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#475569] hover:text-[#0F172A] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            Kembali ke Survei
          </button>
        </header>

        <main className="flex-1 flex items-center justify-center p-6">
          <form
            onSubmit={isSetupMode ? handleCreateInitialPassword : handleUnlockWithPassword}
            className="max-w-md w-full bg-white border border-[#E2E8F0] rounded-2xl p-8 sm:p-10"
          >
            <div className="w-12 h-12 rounded-xl bg-[#EFF6FF] text-[#1D4ED8] flex items-center justify-center mx-auto mb-5">
              <KeyRound className="w-6 h-6" />
            </div>
            <h1 className="font-display text-2xl font-bold text-[#0F172A] text-center mb-2">
              {isSetupMode ? 'Buat Password Admin Toko' : 'Masukkan Password Admin'}
            </h1>
            <p className="text-sm text-[#475569] text-center leading-relaxed mb-6">
              {isSetupMode
                ? 'Langkah 2 dari 2 — Tetapkan password khusus admin toko agar panel survei tetap terkunci meski perangkat sedang terbuka.'
                : `Verifikasi password admin ${setting.storeName} untuk membuka laporan & data pelanggan.`}
            </p>

            <div className="space-y-4">
              <div>
                <label
                  htmlFor="admin-pw-input"
                  className="block text-xs font-semibold text-[#334155] mb-1.5"
                >
                  {isSetupMode ? 'Password Baru Admin' : 'Password Admin Toko'}
                </label>
                <div className="relative">
                  <input
                    id="admin-pw-input"
                    type={showPw ? 'text' : 'password'}
                    autoFocus
                    maxLength={FIELD_LIMITS.adminPasswordMax}
                    value={pwInput}
                    onChange={(e) => {
                      setPwInput(e.target.value);
                      setPwError(null);
                    }}
                    placeholder={isSetupMode ? 'Minimal 6 karakter' : 'Masukkan password'}
                    className="w-full pl-3.5 pr-10 py-3 text-sm bg-[#F8FAFC] focus:bg-white border border-[#CBD5E1] rounded-xl text-[#0F172A]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw((prev) => !prev)}
                    className="p-1.5 text-[#64748B] hover:text-[#0F172A] absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer"
                    aria-label={showPw ? 'Sembunyikan password' : 'Tampilkan password'}
                  >
                    {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {isSetupMode && (
                <div>
                  <label
                    htmlFor="admin-pw-confirm"
                    className="block text-xs font-semibold text-[#334155] mb-1.5"
                  >
                    Konfirmasi Password Admin
                  </label>
                  <input
                    id="admin-pw-confirm"
                    type={showPw ? 'text' : 'password'}
                    maxLength={FIELD_LIMITS.adminPasswordMax}
                    value={pwConfirm}
                    onChange={(e) => {
                      setPwConfirm(e.target.value);
                      setPwError(null);
                    }}
                    placeholder="Ulangi password baru"
                    className="w-full px-3.5 py-3 text-sm bg-[#F8FAFC] focus:bg-white border border-[#CBD5E1] rounded-xl text-[#0F172A]"
                  />
                </div>
              )}
            </div>

            {pwError && (
              <p className="mt-4 text-xs font-medium text-[#DC2626]" role="alert">
                {pwError}
              </p>
            )}

            <button
              type="submit"
              disabled={pwSubmitting}
              className="mt-6 w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-xl transition-colors cursor-pointer disabled:opacity-60"
            >
              {pwSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
              {isSetupMode ? 'Simpan & Buka Panel Admin' : 'Buka Panel Admin'}
            </button>

            <div className="mt-6 pt-5 border-t border-[#F1F5F9] flex items-center justify-between text-xs text-[#64748B]">
              <span className="truncate max-w-[200px]">{user.email}</span>
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="text-[#DC2626] font-medium hover:underline cursor-pointer whitespace-nowrap"
              >
                Keluar Akun
              </button>
            </div>
          </form>
        </main>
      </div>
    );
  }

  // Authenticated & Password-Unlocked Admin Workspace
  const currentMeta = TAB_META[activeTab];

  return (
    <div className="min-h-screen bg-[#F6F8FA] flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 bg-white border-r border-[#E2E8F0] min-h-screen sticky top-0 h-screen no-print">
        <div className="px-6 py-5 border-b border-[#E2E8F0]">
          <p className="font-display text-lg font-bold tracking-tight text-[#0F172A]">
            {setting.storeName}
          </p>
          <p className="text-xs text-[#64748B] mt-0.5">Panel Admin &amp; Analitik</p>
        </div>

        <nav className="flex-1 p-4 space-y-1">
          {(Object.keys(TAB_META) as AdminTab[]).map((tabKey) => {
            const Icon = TAB_META[tabKey].icon;
            const active = activeTab === tabKey;
            return (
              <button
                key={tabKey}
                type="button"
                onClick={() => setActiveTab(tabKey)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#EFF6FF] text-[#1D4ED8]'
                    : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{TAB_META[tabKey].label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#E2E8F0] space-y-1.5">
          <div className="px-2 pb-2">
            <p className="text-xs font-medium text-[#0F172A] truncate">
              {user.displayName || 'Admin Toko'}
            </p>
            <p className="text-[11px] text-[#64748B] truncate">{user.email}</p>
          </div>
          <button
            type="button"
            onClick={handleLockPanel}
            className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-[#0F172A] hover:bg-[#F1F5F9] rounded-lg transition-colors cursor-pointer"
          >
            <Lock className="w-3.5 h-3.5" />
            Kunci Panel
          </button>
          <button
            type="button"
            onClick={onBackToSurvey}
            className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-[#475569] hover:text-[#0F172A] hover:bg-[#F8FAFC] rounded-lg transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Lihat Halaman Survei
          </button>
          <button
            type="button"
            onClick={() => void handleSignOut()}
            className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-[#DC2626] hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Keluar
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="bg-white border-b border-[#E2E8F0] px-5 sm:px-8 py-4 flex items-center justify-between gap-4 no-print">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-[#64748B] lg:hidden mb-0.5">
              <span className="font-semibold text-[#0F172A]">{setting.storeName}</span>
              <span aria-hidden="true">/</span>
              <span>Admin</span>
            </div>
            <h1 className="font-display text-lg sm:text-xl font-bold text-[#0F172A] truncate">
              {currentMeta.title}
            </h1>
            <p className="hidden sm:block text-xs text-[#64748B] mt-0.5 truncate">
              {currentMeta.subtitle}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void loadAdminData(true)}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#0F172A] bg-white border border-[#E2E8F0] hover:bg-[#F8FAFC] rounded-lg transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Segarkan</span>
            </button>
            <button
              type="button"
              onClick={handleLockPanel}
              className="lg:hidden p-2 text-[#0F172A] border border-[#E2E8F0] rounded-lg"
              aria-label="Kunci Panel"
            >
              <Lock className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onBackToSurvey}
              className="lg:hidden inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#475569] border border-[#E2E8F0] rounded-lg whitespace-nowrap"
            >
              Survei
            </button>
          </div>
        </header>

        {/* Mobile Tab Navigation */}
        <div className="lg:hidden bg-white border-b border-[#E2E8F0] px-4 py-2 flex items-center gap-1 overflow-x-auto no-print">
          {(Object.keys(TAB_META) as AdminTab[]).map((tabKey) => {
            const Icon = TAB_META[tabKey].icon;
            const active = activeTab === tabKey;
            return (
              <button
                key={tabKey}
                type="button"
                onClick={() => setActiveTab(tabKey)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active ? 'bg-[#EFF6FF] text-[#1D4ED8]' : 'text-[#475569]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {TAB_META[tabKey].label}
              </button>
            );
          })}
        </div>

        {/* Viewport Body */}
        <main className="flex-1 p-5 sm:p-8 max-w-[1280px] w-full mx-auto">
          {dataError && (
            <div className="mb-5 p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-[#DC2626]">
              {dataError}
            </div>
          )}

          {activeTab === 'analytics' && (
            <AnalyticsTab
              responses={responses}
              loading={dataLoading}
              onLoadSample={handleLoadSample}
              seedingSample={seedingSample}
            />
          )}

          {activeTab === 'responses' && (
            <ResponsesTab
              responses={responses}
              questions={questions}
              loading={dataLoading}
              onDelete={handleDeleteResponse}
            />
          )}

          {activeTab === 'questions' && (
            <QuestionsEditorTab
              questions={questions}
              isSeeded={isSeeded}
              setting={setting}
              loading={dataLoading}
              onSeedDefaults={handleSeedDefaults}
              onSaveQuestion={handleSaveQuestion}
              onToggleActive={handleToggleActive}
              onDeleteQuestion={handleDeleteQuestion}
              onReorderQuestions={handleReorderQuestions}
              onSaveSetting={handleSaveSetting}
            />
          )}

          {activeTab === 'security' && (
            <div className="max-w-lg bg-white border border-[#E2E8F0] rounded-2xl p-6 sm:p-8">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-xl bg-[#EFF6FF] text-[#1D4ED8] flex items-center justify-center shrink-0">
                  <KeyRound className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-display text-base font-bold text-[#0F172A]">
                    Ubah Password Admin Toko
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    Password disimpan terenkripsi dengan hash SHA-256 &amp; salt acak.
                  </p>
                </div>
              </div>

              <form onSubmit={handleChangePassword} className="space-y-4 mt-5">
                <div>
                  <label className="block text-xs font-semibold text-[#334155] mb-1.5">
                    Password Saat Ini
                  </label>
                  <input
                    type="password"
                    required
                    maxLength={FIELD_LIMITS.adminPasswordMax}
                    value={oldPw}
                    onChange={(e) => setOldPw(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#F8FAFC] focus:bg-white border border-[#CBD5E1] rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#334155] mb-1.5">
                    Password Baru (minimal {FIELD_LIMITS.adminPasswordMin} karakter)
                  </label>
                  <input
                    type="password"
                    required
                    maxLength={FIELD_LIMITS.adminPasswordMax}
                    value={newPw}
                    onChange={(e) => setNewPw(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#F8FAFC] focus:bg-white border border-[#CBD5E1] rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#334155] mb-1.5">
                    Konfirmasi Password Baru
                  </label>
                  <input
                    type="password"
                    required
                    maxLength={FIELD_LIMITS.adminPasswordMax}
                    value={newPwConfirm}
                    onChange={(e) => setNewPwConfirm(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#F8FAFC] focus:bg-white border border-[#CBD5E1] rounded-xl"
                  />
                </div>

                {changeMsg && (
                  <p
                    className={`text-xs font-medium ${
                      changeMsg.type === 'ok' ? 'text-[#059669]' : 'text-[#DC2626]'
                    }`}
                    role="alert"
                  >
                    {changeMsg.text}
                  </p>
                )}

                <div className="pt-2 flex flex-wrap items-center gap-3">
                  <button
                    type="submit"
                    disabled={changingPw}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-xl cursor-pointer disabled:opacity-60"
                  >
                    {changingPw && <Loader2 className="w-4 h-4 animate-spin" />}
                    Simpan Password Baru
                  </button>
                  <button
                    type="button"
                    onClick={handleLockPanel}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium text-[#0F172A] bg-[#F1F5F9] hover:bg-[#E2E8F0] rounded-xl cursor-pointer"
                  >
                    <Lock className="w-4 h-4" />
                    Kunci Sekarang
                  </button>
                </div>
              </form>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
