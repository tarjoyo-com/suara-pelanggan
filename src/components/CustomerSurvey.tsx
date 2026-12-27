import React, { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Loader2,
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
import { WelcomeScreen } from './WelcomeScreen';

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
    x: direction > 0 ? 28 : -28,
    opacity: 0,
  }),
  center: {
    x: 0,
    opacity: 1,
  },
  exit: (direction: number) => ({
    x: direction > 0 ? -28 : 28,
    opacity: 0,
  }),
};

const smoothEase: [number, number, number, number] = [0.22, 1, 0.36, 1];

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
      <div
        className="flex-1 min-h-screen flex flex-col items-center justify-center bg-[#F4F9FF] px-6"
        role="status"
        aria-live="polite"
      >
        <svg
          viewBox="0 0 64 40"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-12 h-8 mb-4"
          aria-hidden="true"
        >
          <path d="M8 4H34L31.5 11.5H22.2L14.8 36H6.2L13.6 11.5H5.5L8 4Z" fill="#0052D9" />
          <path
            d="M57.5 11.8C55.2 6.8 50.4 4 44.2 4C34.8 4 27.2 11.1 25.1 20C23 28.9 27.8 36 37.5 36C44.5 36 50.4 32.8 54 27.2L46.4 23.6C44.4 26.8 41.5 28.5 38.1 28.5C33.4 28.5 31.3 25 32.5 20C33.7 15 37.6 11.5 42.6 11.5C45.8 11.5 48.1 13 49.4 15.8L57.5 11.8Z"
            fill="#0052D9"
          />
        </svg>
        <div className="flex items-center gap-2.5 text-sm font-medium text-[#475569]">
          <Loader2 className="w-4 h-4 animate-spin text-[#0052D9]" />
          <span>Memuat survei...</span>
        </div>
      </div>
    );
  }

  return (
    <main className="flex-1 flex flex-col w-full overflow-x-clip">
      <AnimatePresence mode="wait">
        {stage === 'welcome' && (
          <motion.section
            key="welcome"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24, ease: smoothEase }}
            className="w-full flex-1 flex flex-col"
          >
            <WelcomeScreen
              setting={setting}
              totalQuestions={total}
              onStart={handleStart}
              onOpenAdmin={onOpenAdmin}
            />
          </motion.section>
        )}

        {stage === 'questions' && currentQuestion && (
          <motion.section
            key="question-shell"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.26, ease: smoothEase }}
            className="w-full max-w-[1104px] mx-auto px-5 sm:px-8 pt-6 sm:pt-10 pb-8 sm:pb-12"
          >
            {/* Animated Question Content */}
            <div className="bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden flex flex-col min-h-[460px] md:min-h-[520px]">
              <AnimatePresence mode="wait" custom={direction} initial={false}>
                <motion.div
                  key={currentQuestion.id}
                  custom={direction}
                  variants={slideVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={{ duration: 0.24, ease: smoothEase }}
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
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.28, ease: smoothEase }}
            className="w-full flex-1 flex items-center justify-center px-5 sm:px-8 py-8 sm:py-12"
          >
            <div className="max-w-[560px] w-full bg-white border border-[#E2E8F0] rounded-2xl p-8 sm:p-12 text-center">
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
            </div>
          </motion.section>
        )}
      </AnimatePresence>
    </main>
  );
}
