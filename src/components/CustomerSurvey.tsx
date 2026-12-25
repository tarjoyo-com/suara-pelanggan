import React, { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Loader2,
  Lock,
  Phone,
  RotateCcw,
  Send,
  Star,
  User,
} from 'lucide-react';
import { HERO_IMAGE_URL } from '../data/defaultSurvey';
import { normalizeWhatsappInput, submitCustomerResponse } from '../lib/surveyService';
import {
  AnswerValue,
  FIELD_LIMITS,
  StoreSetting,
  SurveyQuestion,
} from '../types/survey';
import { ResilientImage } from './ResilientImage';

interface CustomerSurveyProps {
  questions: SurveyQuestion[];
  setting: StoreSetting;
  loading: boolean;
}

type SurveyStage = 'welcome' | 'identity' | 'questions' | 'submitted';

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L'];

const RATING_LABELS: Record<number, string> = {
  1: 'Sangat Kurang',
  2: 'Kurang',
  3: 'Cukup',
  4: 'Baik',
  5: 'Sangat Baik',
};

const slideVariants = {
  enter: (direction: number) => ({
    x: direction > 0 ? 44 : -44,
    opacity: 0,
    scale: 0.985,
  }),
  center: {
    x: 0,
    opacity: 1,
    scale: 1,
  },
  exit: (direction: number) => ({
    x: direction > 0 ? -44 : 44,
    opacity: 0,
    scale: 0.985,
  }),
};

const smoothEase: [number, number, number, number] = [0.16, 1, 0.3, 1];

export function CustomerSurvey({
  questions,
  setting,
  loading,
}: CustomerSurveyProps) {
  const [stage, setStage] = useState<SurveyStage>('welcome');
  const [customerName, setCustomerName] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [identityError, setIdentityError] = useState<string | null>(null);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [answers, setAnswers] = useState<Record<string, AnswerValue>>({});
  const [validationError, setValidationError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const total = questions.length;
  const currentQuestion = questions[currentIndex];
  const progressRatio = total > 0 ? (currentIndex + 1) / total : 0;

  const currentAnswer = currentQuestion ? answers[currentQuestion.id] : undefined;

  const isQuestionAnswered = useCallback(
    (q: SurveyQuestion | undefined, val: AnswerValue | undefined): boolean => {
      if (!q) return false;
      if (q.type === 'rating') return typeof val === 'number' && val >= 1 && val <= 5;
      if (q.type === 'single_choice') return typeof val === 'string' && val.trim().length > 0;
      if (q.type === 'multi_choice') return Array.isArray(val) && val.length > 0;
      if (q.type === 'text') return typeof val === 'string' && val.trim().length > 0;
      return false;
    },
    [],
  );

  const handleStart = () => {
    setDirection(1);
    setIdentityError(null);
    setValidationError(null);
    setSubmitError(null);
    setStage('identity');
  };

  const handleIdentityNext = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleanName = customerName.trim();
    const cleanWa = normalizeWhatsappInput(whatsappNumber);
    const digitsOnly = cleanWa.replace(/\D/g, '');

    if (cleanName.length < 2) {
      setIdentityError('Mohon masukkan nama lengkap Anda (minimal 2 huruf).');
      return;
    }
    if (digitsOnly.length < 9 || digitsOnly.length > 15) {
      setIdentityError('Mohon masukkan nomor WhatsApp yang valid (9–15 angka, contoh: 081234567890).');
      return;
    }

    setCustomerName(cleanName);
    setWhatsappNumber(cleanWa);
    setIdentityError(null);
    setDirection(1);
    setCurrentIndex(0);
    setStage('questions');
  };

  const handleRestart = () => {
    setCustomerName('');
    setWhatsappNumber('');
    setIdentityError(null);
    setAnswers({});
    setCurrentIndex(0);
    setDirection(1);
    setValidationError(null);
    setSubmitError(null);
    setStage('welcome');
  };

  const handleSubmit = useCallback(async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      await submitCustomerResponse(questions, answers, {
        name: customerName,
        whatsapp: whatsappNumber,
      });
      setDirection(1);
      setStage('submitted');
    } catch {
      setSubmitError(
        'Gagal mengirim penilaian. Mohon periksa koneksi internet Anda lalu coba kirim kembali.',
      );
    } finally {
      setIsSubmitting(false);
    }
  }, [answers, customerName, isSubmitting, questions, whatsappNumber]);

  const handleNext = useCallback(() => {
    if (!currentQuestion) return;
    const answered = isQuestionAnswered(currentQuestion, answers[currentQuestion.id]);
    if (currentQuestion.required && !answered) {
      setValidationError('Mohon pilih atau isi jawaban terlebih dahulu untuk melanjutkan.');
      return;
    }
    setValidationError(null);
    if (currentIndex < total - 1) {
      setDirection(1);
      setCurrentIndex((prev) => prev + 1);
    } else {
      void handleSubmit();
    }
  }, [answers, currentIndex, currentQuestion, handleSubmit, isQuestionAnswered, total]);

  const handleBack = useCallback(() => {
    setValidationError(null);
    setSubmitError(null);
    if (currentIndex > 0) {
      setDirection(-1);
      setCurrentIndex((prev) => prev - 1);
    } else {
      setDirection(-1);
      setStage('identity');
    }
  }, [currentIndex]);

  const setAnswer = (questionId: string, value: AnswerValue) => {
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
    setValidationError(null);
  };

  const toggleMultiChoice = (questionId: string, option: string) => {
    setAnswers((prev) => {
      const existing = Array.isArray(prev[questionId]) ? (prev[questionId] as string[]) : [];
      const exists = existing.includes(option);
      const updated = exists ? existing.filter((o) => o !== option) : [...existing, option];
      return { ...prev, [questionId]: updated };
    });
    setValidationError(null);
  };

  useEffect(() => {
    if (stage !== 'questions' || !currentQuestion) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      const isTextInput = tag === 'TEXTAREA' || tag === 'INPUT';

      if (currentQuestion.type === 'rating' && !isTextInput) {
        const num = Number(e.key);
        if (num >= 1 && num <= 5) {
          setAnswer(currentQuestion.id, num);
          return;
        }
      }

      if (currentQuestion.type === 'single_choice' && !isTextInput) {
        const upper = e.key.toUpperCase();
        const idx = LETTERS.indexOf(upper);
        if (idx >= 0 && idx < currentQuestion.options.length) {
          setAnswer(currentQuestion.id, currentQuestion.options[idx]);
          return;
        }
      }

      if (e.key === 'Enter' && !isTextInput && !e.shiftKey) {
        e.preventDefault();
        handleNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentQuestion, handleNext, stage]);

  if (loading) {
    return (
      <div className="max-w-[1160px] mx-auto px-5 sm:px-8 py-14 sm:py-20">
        <div className="grid lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center gap-5">
            <div className="h-4 w-48 bg-[#E2E8F0] rounded animate-pulse" />
            <div className="h-12 w-full bg-[#E2E8F0] rounded-lg animate-pulse" />
            <div className="h-20 w-5/6 bg-[#E2E8F0] rounded-lg animate-pulse" />
            <div className="h-12 w-44 bg-[#E2E8F0] rounded-xl animate-pulse" />
          </div>
          <div className="lg:col-span-6 min-h-[320px] bg-[#E2E8F0] rounded-2xl animate-pulse" />
        </div>
      </div>
    );
  }

  return (
    <main className="flex-1 flex flex-col justify-center w-full max-w-[1160px] mx-auto px-5 sm:px-8 py-8 sm:py-12">
      <AnimatePresence mode="wait" custom={direction}>
        {stage === 'welcome' && (
          <motion.section
            key="welcome"
            custom={direction}
            variants={slideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.42, ease: smoothEase }}
            className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-stretch"
          >
            <div className="lg:col-span-6 flex flex-col justify-center py-4 lg:py-8">
              <p className="text-sm font-medium text-[#1D4ED8] mb-4">
                {setting.storeName} · Laptop, Komputer &amp; Aksesoris
              </p>
              <h1 className="font-display text-[clamp(2rem,3.6vw,3.1rem)] font-bold leading-[1.12] tracking-[-0.025em] text-[#0F172A] text-balance mb-5">
                {setting.welcomeTitle}
              </h1>
              <p className="text-base sm:text-[17px] leading-[1.65] text-[#475569] max-w-[50ch] mb-8">
                {setting.welcomeSubtitle}
              </p>

              <div className="flex flex-wrap items-center gap-5 mb-8">
                <button
                  type="button"
                  onClick={handleStart}
                  disabled={total === 0}
                  className="group inline-flex items-center justify-center gap-2.5 px-7 py-3.5 text-[15px] font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] active:scale-[0.985] rounded-xl transition-all cursor-pointer disabled:opacity-50 whitespace-nowrap"
                >
                  Mulai Survei
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </button>
                <span className="text-sm text-[#64748B] tabular-nums">
                  {total} pertanyaan singkat · ± 1 menit
                </span>
              </div>

              <div className="pt-6 border-t border-[#E2E8F0] flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#64748B]">
                <span className="inline-flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-[#475569]" />
                  Data &amp; hasil survei rahasia internal
                </span>
                <span aria-hidden="true">·</span>
                <span>Satu pertanyaan setiap langkah</span>
              </div>
            </div>

            <div className="lg:col-span-6 flex">
              <div className="relative w-full min-h-[260px] sm:min-h-[360px] lg:min-h-[440px] rounded-2xl overflow-hidden bg-[#E2E8F0]">
                <ResilientImage
                  src={HERO_IMAGE_URL}
                  alt="Interior showroom laptop dan komputer Turja Computer"
                  className="w-full h-full object-cover"
                  fallbackLabel="Turja Computer Showroom"
                />
              </div>
            </div>
          </motion.section>
        )}

        {stage === 'identity' && (
          <motion.section
            key="identity"
            custom={direction}
            variants={slideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.36, ease: smoothEase }}
            className="w-full max-w-[560px] mx-auto"
          >
            <div className="flex items-center justify-between text-sm mb-4">
              <button
                type="button"
                onClick={() => {
                  setDirection(-1);
                  setStage('welcome');
                }}
                className="inline-flex items-center gap-1.5 text-[#475569] hover:text-[#0F172A] transition-colors cursor-pointer font-medium whitespace-nowrap"
              >
                <ArrowLeft className="w-4 h-4" />
                Kembali
              </button>
              <span className="text-xs font-medium text-[#64748B]">
                Langkah awal sebelum survei
              </span>
            </div>

            <form
              onSubmit={handleIdentityNext}
              className="bg-white border border-[#E2E8F0] rounded-2xl p-6 sm:p-10"
              noValidate
            >
              <p className="text-xs font-medium text-[#1D4ED8] mb-2">
                Data Pelanggan · Wajib Diisi
              </p>
              <h2 className="font-display text-2xl sm:text-[26px] font-bold tracking-[-0.02em] text-[#0F172A] mb-2">
                Perkenalkan diri Anda terlebih dahulu
              </h2>
              <p className="text-sm text-[#64748B] leading-relaxed mb-7">
                Data nama dan nomor WhatsApp Anda hanya dapat dilihat oleh pengelola{' '}
                {setting.storeName} untuk keperluan tindak lanjut layanan.
              </p>

              <div className="space-y-4">
                <div>
                  <label
                    htmlFor="customer-name"
                    className="block text-xs font-semibold text-[#334155] mb-1.5"
                  >
                    Nama Lengkap <span className="text-[#DC2626]">*</span>
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="customer-name"
                      type="text"
                      required
                      autoFocus
                      maxLength={FIELD_LIMITS.customerName}
                      value={customerName}
                      onChange={(e) => {
                        setCustomerName(e.target.value);
                        setIdentityError(null);
                      }}
                      placeholder="Contoh: Budi Santoso"
                      className="w-full pl-10 pr-4 py-3 text-[15px] bg-[#F8FAFC] focus:bg-white border border-[#CBD5E1] rounded-xl text-[#0F172A] placeholder:text-[#94A3B8] transition-colors"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="customer-wa"
                    className="block text-xs font-semibold text-[#334155] mb-1.5"
                  >
                    Nomor WhatsApp <span className="text-[#DC2626]">*</span>
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="customer-wa"
                      type="tel"
                      inputMode="tel"
                      required
                      maxLength={FIELD_LIMITS.whatsappNumber}
                      value={whatsappNumber}
                      onChange={(e) => {
                        const filtered = e.target.value.replace(/[^0-9+\-\s]/g, '');
                        setWhatsappNumber(filtered);
                        setIdentityError(null);
                      }}
                      placeholder="Contoh: 081234567890"
                      className="w-full pl-10 pr-4 py-3 text-[15px] font-mono bg-[#F8FAFC] focus:bg-white border border-[#CBD5E1] rounded-xl text-[#0F172A] placeholder:font-sans placeholder:text-[#94A3B8] transition-colors"
                    />
                  </div>
                </div>
              </div>

              <AnimatePresence>
                {identityError && (
                  <motion.p
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="mt-4 text-sm font-medium text-[#DC2626]"
                    role="alert"
                  >
                    {identityError}
                  </motion.p>
                )}
              </AnimatePresence>

              <div className="mt-7 pt-5 border-t border-[#F1F5F9] flex items-center justify-between gap-4">
                <span className="inline-flex items-center gap-1.5 text-xs text-[#64748B]">
                  <Lock className="w-3.5 h-3.5" />
                  Kerahasiaan terjaga
                </span>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] active:scale-[0.985] rounded-xl transition-all cursor-pointer whitespace-nowrap"
                >
                  Lanjut ke Survei
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </form>
          </motion.section>
        )}

        {stage === 'questions' && currentQuestion && (
          <motion.section
            key="question-shell"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.3, ease: smoothEase }}
            className="w-full max-w-[1040px] mx-auto"
          >
            {/* Progress Header */}
            <div className="mb-6 sm:mb-8">
              <div className="flex items-center justify-between gap-4 text-sm mb-2.5">
                <button
                  type="button"
                  onClick={handleBack}
                  className="inline-flex items-center gap-1.5 text-[#475569] hover:text-[#0F172A] transition-colors cursor-pointer font-medium whitespace-nowrap"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Kembali
                </button>
                <span className="text-[#475569] font-medium tabular-nums whitespace-nowrap">
                  Pertanyaan {currentIndex + 1} dari {total}
                </span>
              </div>
              <div className="h-1.5 w-full bg-[#E2E8F0] rounded-full overflow-hidden">
                <motion.div
                  className="h-full bg-[#1D4ED8] origin-left rounded-full"
                  initial={false}
                  animate={{ scaleX: progressRatio }}
                  transition={{ duration: 0.4, ease: smoothEase }}
                />
              </div>
            </div>

            {/* Animated Question Content */}
            <div className="bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden">
              <AnimatePresence mode="wait" custom={direction}>
                <motion.div
                  key={currentQuestion.id}
                  custom={direction}
                  variants={slideVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={{ duration: 0.32, ease: smoothEase }}
                  className={
                    currentQuestion.imageUrl
                      ? 'grid md:grid-cols-12 items-stretch'
                      : 'p-6 sm:p-10 md:p-12 max-w-[720px] mx-auto'
                  }
                >
                  {currentQuestion.imageUrl && (
                    <div className="md:col-span-5 min-h-[200px] sm:min-h-[240px] md:min-h-[400px] bg-[#EEF2F6]">
                      <ResilientImage
                        src={currentQuestion.imageUrl}
                        alt={currentQuestion.title}
                        className="w-full h-full object-cover"
                        fallbackLabel={currentQuestion.title}
                      />
                    </div>
                  )}

                  <div
                    className={
                      currentQuestion.imageUrl
                        ? 'md:col-span-7 p-6 sm:p-8 lg:p-10 flex flex-col justify-between'
                        : 'flex flex-col'
                    }
                  >
                    <div>
                      <div className="flex items-center gap-2 text-xs font-medium text-[#1D4ED8] mb-3">
                        <span>{currentQuestion.title}</span>
                        {!currentQuestion.required && (
                          <>
                            <span aria-hidden="true" className="text-[#94A3B8]">·</span>
                            <span className="text-[#64748B]">Opsional</span>
                          </>
                        )}
                      </div>

                      <h2 className="font-display text-[clamp(1.35rem,2.4vw,1.85rem)] font-bold leading-[1.24] tracking-[-0.02em] text-[#0F172A] text-balance mb-3">
                        {currentQuestion.prompt}
                      </h2>

                      {currentQuestion.description && (
                        <p className="text-sm sm:text-[15px] text-[#64748B] leading-relaxed mb-7">
                          {currentQuestion.description}
                        </p>
                      )}

                      <div className={!currentQuestion.description ? 'mt-6' : ''}>
                        {currentQuestion.type === 'rating' && (
                          <div>
                            <div className="grid grid-cols-5 gap-2 sm:gap-3">
                              {[1, 2, 3, 4, 5].map((num) => {
                                const selected = currentAnswer === num;
                                return (
                                  <motion.button
                                    key={num}
                                    type="button"
                                    whileTap={{ scale: 0.94 }}
                                    onClick={() => setAnswer(currentQuestion.id, num)}
                                    className={`group flex flex-col items-center justify-center py-4 sm:py-5 rounded-xl border transition-all cursor-pointer select-none ${
                                      selected
                                        ? 'bg-[#1D4ED8] border-[#1D4ED8] text-white'
                                        : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#0F172A] hover:border-[#1D4ED8]/60 hover:bg-[#EFF6FF]/60'
                                    }`}
                                    aria-label={`Nilai ${num} dari 5 - ${RATING_LABELS[num]}`}
                                    aria-pressed={selected}
                                  >
                                    <Star
                                      className={`w-5 h-5 sm:w-6 sm:h-6 mb-2 transition-transform group-hover:scale-110 ${
                                        selected
                                          ? 'fill-white text-white'
                                          : typeof currentAnswer === 'number' && num <= currentAnswer
                                            ? 'fill-[#1D4ED8] text-[#1D4ED8]'
                                            : 'text-[#94A3B8]'
                                      }`}
                                      strokeWidth={1.75}
                                    />
                                    <span className="font-mono text-base sm:text-lg font-semibold tabular-nums">
                                      {num}
                                    </span>
                                  </motion.button>
                                );
                              })}
                            </div>
                            <div className="flex items-center justify-between text-xs text-[#64748B] mt-3 px-0.5">
                              <span>{currentQuestion.minLabel || 'Sangat Kurang'}</span>
                              <span className="font-medium text-[#1D4ED8]">
                                {typeof currentAnswer === 'number' && currentAnswer >= 1
                                  ? RATING_LABELS[currentAnswer]
                                  : ''}
                              </span>
                              <span>{currentQuestion.maxLabel || 'Sangat Baik'}</span>
                            </div>
                          </div>
                        )}

                        {currentQuestion.type === 'single_choice' && (
                          <div className="flex flex-col gap-2.5">
                            {currentQuestion.options.map((opt, idx) => {
                              const selected = currentAnswer === opt;
                              return (
                                <motion.button
                                  key={opt}
                                  type="button"
                                  whileTap={{ scale: 0.99 }}
                                  onClick={() => setAnswer(currentQuestion.id, opt)}
                                  className={`w-full flex items-center gap-3.5 px-4 py-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                                    selected
                                      ? 'bg-[#EFF6FF] border-[#1D4ED8] text-[#0F172A]'
                                      : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#0F172A] hover:border-[#94A3B8] hover:bg-white'
                                  }`}
                                  aria-pressed={selected}
                                >
                                  <span
                                    className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-mono font-semibold shrink-0 transition-colors ${
                                      selected
                                        ? 'bg-[#1D4ED8] text-white'
                                        : 'bg-white border border-[#CBD5E1] text-[#475569]'
                                    }`}
                                  >
                                    {selected ? <Check className="w-4 h-4" /> : LETTERS[idx] || idx + 1}
                                  </span>
                                  <span className="text-sm sm:text-[15px] font-medium leading-snug">
                                    {opt}
                                  </span>
                                </motion.button>
                              );
                            })}
                          </div>
                        )}

                        {currentQuestion.type === 'multi_choice' && (
                          <div className="flex flex-col gap-2.5">
                            {currentQuestion.options.map((opt) => {
                              const selectedList = Array.isArray(currentAnswer)
                                ? (currentAnswer as string[])
                                : [];
                              const selected = selectedList.includes(opt);
                              return (
                                <motion.button
                                  key={opt}
                                  type="button"
                                  whileTap={{ scale: 0.99 }}
                                  onClick={() => toggleMultiChoice(currentQuestion.id, opt)}
                                  className={`w-full flex items-center gap-3.5 px-4 py-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                                    selected
                                      ? 'bg-[#EFF6FF] border-[#1D4ED8] text-[#0F172A]'
                                      : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#0F172A] hover:border-[#94A3B8] hover:bg-white'
                                  }`}
                                  aria-pressed={selected}
                                >
                                  <span
                                    className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 transition-colors ${
                                      selected
                                        ? 'bg-[#1D4ED8] text-white'
                                        : 'bg-white border border-[#CBD5E1]'
                                    }`}
                                  >
                                    {selected && <Check className="w-3.5 h-3.5" />}
                                  </span>
                                  <span className="text-sm sm:text-[15px] font-medium leading-snug">
                                    {opt}
                                  </span>
                                </motion.button>
                              );
                            })}
                          </div>
                        )}

                        {currentQuestion.type === 'text' && (
                          <div>
                            <textarea
                              value={typeof currentAnswer === 'string' ? currentAnswer : ''}
                              onChange={(e) =>
                                setAnswer(
                                  currentQuestion.id,
                                  e.target.value.slice(0, FIELD_LIMITS.suggestionText),
                                )
                              }
                              rows={4}
                              maxLength={FIELD_LIMITS.suggestionText}
                              placeholder="Tuliskan saran, kritik, atau masukan Anda di sini..."
                              className="w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] focus:bg-white px-4 py-3.5 text-[15px] text-[#0F172A] placeholder:text-[#94A3B8] leading-relaxed resize-none transition-colors"
                            />
                            <div className="flex items-center justify-between text-xs text-[#64748B] mt-2">
                              <span>Masukan Anda sangat berarti bagi kami.</span>
                              <span className="font-mono tabular-nums">
                                {typeof currentAnswer === 'string' ? currentAnswer.length : 0} /{' '}
                                {FIELD_LIMITS.suggestionText}
                              </span>
                            </div>
                          </div>
                        )}
                      </div>

                      <AnimatePresence>
                        {(validationError || submitError) && (
                          <motion.p
                            initial={{ opacity: 0, y: -6 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0 }}
                            className="mt-4 text-sm text-[#DC2626] font-medium"
                            role="alert"
                          >
                            {submitError || validationError}
                          </motion.p>
                        )}
                      </AnimatePresence>
                    </div>

                    <div className="mt-8 pt-6 border-t border-[#F1F5F9] flex items-center justify-between gap-4">
                      <span className="hidden sm:inline text-xs text-[#94A3B8]">
                        {currentQuestion.type === 'rating'
                          ? 'Tips: tekan angka 1–5 atau Enter'
                          : currentQuestion.type === 'text'
                            ? 'Boleh dilewati jika tidak ada'
                            : 'Tekan Enter untuk lanjut'}
                      </span>

                      <div className="flex items-center gap-3 ml-auto">
                        <button
                          type="button"
                          onClick={handleNext}
                          disabled={isSubmitting}
                          className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#0F172A] hover:bg-[#1E293B] active:scale-[0.985] rounded-xl transition-all cursor-pointer disabled:opacity-60 whitespace-nowrap"
                        >
                          {isSubmitting ? (
                            <>
                              <Loader2 className="w-4 h-4 animate-spin" />
                              Mengirim...
                            </>
                          ) : currentIndex < total - 1 ? (
                            <>
                              Lanjut
                              <ArrowRight className="w-4 h-4" />
                            </>
                          ) : (
                            <>
                              Kirim Penilaian
                              <Send className="w-4 h-4" />
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </motion.section>
        )}

        {stage === 'submitted' && (
          <motion.section
            key="submitted"
            initial={{ opacity: 0, scale: 0.96, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.42, ease: smoothEase }}
            className="max-w-[560px] mx-auto w-full bg-white border border-[#E2E8F0] rounded-2xl p-8 sm:p-12 text-center"
          >
            <motion.div
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.12, type: 'spring', stiffness: 280, damping: 20 }}
              className="w-16 h-16 rounded-2xl bg-[#ECFDF5] text-[#059669] flex items-center justify-center mx-auto mb-6"
            >
              <CheckCircle2 className="w-9 h-9" strokeWidth={1.75} />
            </motion.div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.02em] text-[#0F172A] text-balance mb-3">
              {setting.thankYouTitle}
            </h2>
            <p className="text-[15px] leading-relaxed text-[#475569] mb-8">
              Terima kasih, <span className="font-semibold text-[#0F172A]">{customerName}</span>.{' '}
              {setting.thankYouMessage}
            </p>
            <div className="pt-6 border-t border-[#F1F5F9] flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleRestart}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-xl transition-colors cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-4 h-4" />
                Isi Survei Baru
              </button>
            </div>
          </motion.section>
        )}
      </AnimatePresence>
    </main>
  );
}
