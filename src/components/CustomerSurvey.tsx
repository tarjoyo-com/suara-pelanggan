import React, { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Loader2,
  Lock,
  RotateCcw,
  Send,
  Star,
} from 'lucide-react';
import { submitCustomerResponse } from '../lib/surveyService';
import {
  AnswerValue,
  FIELD_LIMITS,
  StoreSetting,
  SurveyQuestion,
} from '../types/survey';
import { ResilientImage } from './ResilientImage';

export type SurveyStage = 'welcome' | 'questions' | 'submitted';

interface CustomerSurveyProps {
  questions: SurveyQuestion[];
  setting: StoreSetting;
  loading: boolean;
  onStageChange?: (stage: SurveyStage) => void;
  onOpenAdmin?: () => void;
}

const LETTERS = ['A', 'B', 'C', 'D', 'E'];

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
  onStageChange,
  onOpenAdmin,
}: CustomerSurveyProps) {
  const [stage, setStage] = useState<SurveyStage>('welcome');

  useEffect(() => {
    onStageChange?.(stage);
  }, [onStageChange, stage]);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [answers, setAnswers] = useState<Record<string, AnswerValue>>({});
  const [validationError, setValidationError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const total = questions.length;
  const currentQuestion = questions[currentIndex];

  const currentAnswer = currentQuestion ? answers[currentQuestion.id] : undefined;

  const isQuestionAnswered = useCallback(
    (q: SurveyQuestion | undefined, val: AnswerValue | undefined): boolean => {
      if (!q) return false;
      if (q.type === 'rating') return typeof val === 'number' && val >= 1 && val <= 5;
      if (q.type === 'single_choice') return typeof val === 'string' && val.trim().length > 0;
      if (q.type === 'multi_choice') return Array.isArray(val) && val.length > 0;
      if (q.type === 'short_text' || q.type === 'text') {
        return typeof val === 'string' && val.trim().length > 0;
      }
      return false;
    },
    [],
  );

  const handleStart = () => {
    setDirection(1);
    setCurrentIndex(0);
    setValidationError(null);
    setSubmitError(null);
    setStage('questions');
  };

  const handleRestart = () => {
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
      await submitCustomerResponse(questions, answers);
      setDirection(1);
      setStage('submitted');
    } catch {
      setSubmitError(
        'Gagal mengirim penilaian. Mohon periksa koneksi internet Anda lalu coba kirim kembali.',
      );
    } finally {
      setIsSubmitting(false);
    }
  }, [answers, isSubmitting, questions]);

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
      setStage('welcome');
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
    <main
      className={`flex-1 flex flex-col w-full max-w-[1160px] mx-auto px-5 sm:px-8 ${
        stage === 'questions' ? 'justify-start pt-6 sm:pt-10 pb-8 sm:pb-12' : 'justify-center py-8 sm:py-12'
      }`}
    >
      <AnimatePresence mode="wait" custom={direction}>
        {stage === 'welcome' && (() => {
          const welcomeImageUrl = setting.heroImageUrl?.trim() ?? '';
          const hasHeroImage = welcomeImageUrl.length > 0;
          return (
            <motion.section
              key="welcome"
              custom={direction}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.42, ease: smoothEase }}
              className={
                hasHeroImage
                  ? 'grid lg:grid-cols-12 gap-8 lg:gap-12 items-stretch'
                  : 'max-w-[680px] mx-auto w-full text-center'
              }
            >
              {hasHeroImage && (
                <div className="lg:col-span-6 flex items-center justify-center">
                  <div className="relative w-full max-w-[260px] sm:max-w-[320px] lg:max-w-[360px] h-[220px] sm:h-[280px] lg:h-[320px] rounded-2xl overflow-hidden bg-transparent flex items-center justify-center">
                    <ResilientImage
                      src={welcomeImageUrl}
                      alt={setting.storeName || 'Foto halaman awal survei'}
                      className={
                        welcomeImageUrl.startsWith('data:image/webp') ||
                        welcomeImageUrl.startsWith('data:image/png') ||
                        /\.png(\?|$)/i.test(welcomeImageUrl) ||
                        /\.webp(\?|$)/i.test(welcomeImageUrl)
                          ? 'max-w-full max-h-full w-auto h-auto object-contain'
                          : 'w-full h-full object-cover rounded-2xl'
                      }
                      fallbackLabel={setting.storeName}
                    />
                  </div>
                </div>
              )}

              <div
                className={
                  hasHeroImage
                    ? 'lg:col-span-6 flex flex-col justify-start items-center text-center lg:items-start lg:text-left pt-0 pb-2'
                    : 'flex flex-col items-center justify-start text-center py-4 sm:py-8'
                }
              >
                <p className="font-display text-lg sm:text-xl font-medium text-[#64748B] mb-6 sm:mb-8">
                  Selamat Datang
                </p>
                <h1 className="font-display text-[clamp(1.75rem,3vw,2.5rem)] font-bold leading-[1.15] tracking-[-0.02em] text-[#0F172A] text-balance mb-2">
                  {setting.welcomeTitle}
                </h1>
                <p className="font-display text-[clamp(2.1rem,4vw,3.35rem)] font-extrabold leading-[1.08] tracking-[-0.03em] text-[#1D4ED8] mb-5">
                  {setting.storeName}
                </p>
                <p
                  className={`text-base sm:text-[17px] leading-[1.65] text-[#475569] max-w-[50ch] mb-8 ${
                    hasHeroImage ? 'mx-auto lg:mx-0' : 'mx-auto'
                  }`}
                >
                  {setting.welcomeSubtitle}
                </p>

                <div
                  className={`flex flex-wrap items-center gap-5 mb-8 ${
                    hasHeroImage ? 'justify-center lg:justify-start' : 'justify-center'
                  }`}
                >
                  <motion.button
                    type="button"
                    onClick={handleStart}
                    disabled={total === 0}
                    animate={
                      total > 0
                        ? { scale: [1, 1.03, 1] }
                        : undefined
                    }
                    transition={{
                      duration: 1.4,
                      repeat: Infinity,
                      repeatDelay: 2.2,
                      ease: 'easeInOut',
                    }}
                    whileHover={{ scale: 1.04, y: -1 }}
                    whileTap={{ scale: 0.96 }}
                    className="group inline-flex items-center justify-center gap-2.5 px-8 py-2.5 text-[15px] font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] shadow-[0_6px_18px_-6px_rgba(29,78,216,0.45)] hover:shadow-[0_10px_24px_-8px_rgba(29,78,216,0.6)] rounded-full transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
                  >
                    Mulai Survei
                    <motion.span
                      animate={total > 0 ? { x: [0, 4, 0] } : undefined}
                      transition={{
                        duration: 1.4,
                        repeat: Infinity,
                        repeatDelay: 0.9,
                        ease: 'easeInOut',
                      }}
                      className="inline-flex"
                    >
                      <ArrowRight className="w-4 h-4" />
                    </motion.span>
                  </motion.button>
                </div>

                <div
                  className={`pt-6 border-t border-[#E2E8F0] flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-[#64748B] w-full ${
                    hasHeroImage ? 'mt-auto justify-center lg:justify-start' : 'justify-center'
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-[#475569]" />
                    Data &amp; hasil survei rahasia internal
                  </span>
                  {onOpenAdmin && (
                    <>
                      <span aria-hidden="true">·</span>
                      <button
                        type="button"
                        onClick={onOpenAdmin}
                        className="font-medium text-[#475569] hover:text-[#1D4ED8] transition-colors cursor-pointer whitespace-nowrap"
                      >
                        Admin Toko
                      </button>
                    </>
                  )}
                </div>
              </div>
            </motion.section>
          );
        })()}

        {stage === 'questions' && currentQuestion && (
          <motion.section
            key="question-shell"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.3, ease: smoothEase }}
            className="w-full max-w-[1040px] mx-auto"
          >
            {/* Animated Question Content */}
            <div className="bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden flex flex-col min-h-[460px] md:min-h-[520px]">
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
                      ? 'flex-1 grid md:grid-cols-12 items-stretch'
                      : 'flex-1 p-6 sm:p-10 md:p-12 flex flex-col'
                  }
                >
                  {currentQuestion.imageUrl && (
                    <div className="md:col-span-5 min-h-[200px] sm:min-h-[240px] md:min-h-0 bg-[#F8FAFC] md:bg-white md:border-r md:border-[#F1F5F9] flex items-center justify-center md:p-5">
                      <ResilientImage
                        src={currentQuestion.imageUrl}
                        alt={currentQuestion.title}
                        className="w-full h-full object-cover md:w-auto md:h-auto md:max-w-full md:max-h-[480px] md:object-contain md:rounded-xl"
                        fallbackLabel={currentQuestion.title}
                      />
                    </div>
                  )}

                  <div
                    className={
                      currentQuestion.imageUrl
                        ? 'md:col-span-7 p-6 sm:p-8 lg:p-10 flex flex-col justify-between'
                        : 'flex-1 flex flex-col justify-between'
                    }
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs font-medium text-[#1D4ED8] mb-3">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="truncate">{currentQuestion.title}</span>
                          {!currentQuestion.required && (
                            <>
                              <span aria-hidden="true" className="text-[#94A3B8]">·</span>
                              <span className="text-[#64748B]">Opsional</span>
                            </>
                          )}
                        </div>
                      </div>

                      <h2 className="font-display text-[clamp(1.35rem,2.4vw,1.85rem)] font-bold leading-[1.24] tracking-[-0.02em] text-[#0F172A] mb-3">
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
                                  key={`${idx}-${opt}`}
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
                            {currentQuestion.options.map((opt, idx) => {
                              const selectedList = Array.isArray(currentAnswer)
                                ? (currentAnswer as string[])
                                : [];
                              const selected = selectedList.includes(opt);
                              return (
                                <motion.button
                                  key={`${idx}-${opt}`}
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

                        {currentQuestion.type === 'short_text' && (
                          <div>
                            <input
                              type="text"
                              value={typeof currentAnswer === 'string' ? currentAnswer : ''}
                              onChange={(e) =>
                                setAnswer(
                                  currentQuestion.id,
                                  e.target.value.slice(0, FIELD_LIMITS.shortText),
                                )
                              }
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  handleNext();
                                }
                              }}
                              maxLength={FIELD_LIMITS.shortText}
                              placeholder="Ketik jawaban singkat Anda..."
                              className="w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] focus:bg-white px-4 py-3.5 text-[15px] text-[#0F172A] placeholder:text-[#94A3B8] transition-colors"
                            />
                            <div className="flex items-center text-xs text-[#64748B] mt-2">
                              <span>Tekan Enter untuk lanjut.</span>
                            </div>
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
                            <div className="flex items-center text-xs text-[#64748B] mt-2">
                              <span>Masukan Anda sangat berarti bagi kami.</span>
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

                    <div className="mt-auto pt-8 flex items-end">
                      <div className="w-full pt-6 border-t border-[#F1F5F9] flex items-center justify-between gap-4">
                      <button
                        type="button"
                        onClick={handleBack}
                        className="inline-flex items-center justify-center gap-2 px-6 py-2 text-sm font-medium text-[#475569] bg-[#F1F5F9] hover:bg-[#E2E8F0] hover:text-[#0F172A] active:scale-[0.985] border border-[#E2E8F0] rounded-full transition-all cursor-pointer whitespace-nowrap"
                      >
                        <ArrowLeft className="w-4 h-4" />
                        Kembali
                      </button>

                      <div className="flex items-center gap-3 ml-auto">
                        <button
                          type="button"
                          onClick={handleNext}
                          disabled={isSubmitting}
                          className="inline-flex items-center justify-center gap-2 px-7 py-2 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] active:scale-[0.985] rounded-full transition-all cursor-pointer disabled:opacity-60 whitespace-nowrap"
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
