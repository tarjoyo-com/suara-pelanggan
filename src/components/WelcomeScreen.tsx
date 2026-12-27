import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  BarChart3,
  ClipboardCheck,
  Headphones,
  Home,
  Lock,
  Menu,
  ShieldCheck,
  Star,
  Trophy,
  X,
} from 'lucide-react';
import { HERO_IMAGE_URL, LEGACY_DEFAULT_HERO_IMAGE_URLS } from '../data/defaultSurvey';
import { StoreSetting } from '../types/survey';
import { ResilientImage } from './ResilientImage';

interface WelcomeScreenProps {
  setting: StoreSetting;
  totalQuestions: number;
  onStart: () => void;
  onOpenAdmin?: () => void;
}

const FEATURES = [
  {
    icon: Trophy,
    title: 'Pelayanan Terbaik',
    description: 'Untuk Kepuasan Anda',
  },
  {
    icon: ShieldCheck,
    title: 'Data Aman',
    description: 'Terjamin Kerahasiaannya',
  },
  {
    icon: Headphones,
    title: 'Dukungan Profesional',
    description: 'Selalu Siap Membantu',
  },
  {
    icon: Star,
    title: 'Kualitas Terpercaya',
    description: 'Pilihan Tepat Anda',
  },
] as const;

function TurjaLogoMark({ className = 'w-9 h-6' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path d="M8 4H34L31.5 11.5H22.2L14.8 36H6.2L13.6 11.5H5.5L8 4Z" fill="#0052D9" />
      <path
        d="M57.5 11.8C55.2 6.8 50.4 4 44.2 4C34.8 4 27.2 11.1 25.1 20C23 28.9 27.8 36 37.5 36C44.5 36 50.4 32.8 54 27.2L46.4 23.6C44.4 26.8 41.5 28.5 38.1 28.5C33.4 28.5 31.3 25 32.5 20C33.7 15 37.6 11.5 42.6 11.5C45.8 11.5 48.1 13 49.4 15.8L57.5 11.8Z"
        fill="#0052D9"
      />
    </svg>
  );
}

function AccentSparkRays({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 44 44"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path d="M10 18L13.5 6" stroke="#0A66FF" strokeWidth="4.2" strokeLinecap="round" />
      <path d="M20.5 24L31.5 13" stroke="#0052D9" strokeWidth="4.2" strokeLinecap="round" />
      <path d="M25.5 33L38 30.5" stroke="#0A66FF" strokeWidth="4.2" strokeLinecap="round" />
    </svg>
  );
}

export function WelcomeScreen({
  setting,
  totalQuestions,
  onStart,
  onOpenAdmin,
}: WelcomeScreenProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const rawHeroUrl = setting.heroImageUrl?.trim() ?? '';
  const heroImageUrl =
    !rawHeroUrl || LEGACY_DEFAULT_HERO_IMAGE_URLS.includes(rawHeroUrl)
      ? HERO_IMAGE_URL
      : rawHeroUrl;

  const scrollToSection = (id: string) => {
    setMobileMenuOpen(false);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <div className="relative min-h-screen w-full overflow-x-clip flex flex-col justify-between bg-[#F4F9FF]">
      {/* Right-side sweeping layered blue ribbons & top-left blue crest (background layer) */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        {/* Top-left subtle royal blue corner crest peeking behind navbar */}
        <svg
          viewBox="0 0 220 220"
          fill="none"
          className="hidden lg:block absolute top-0 left-0 w-44 h-44 z-10"
        >
          <path d="M0 0H185C120 38 62 104 0 180V0Z" fill="#0A66FF" />
          <path d="M0 0H118C76 28 38 72 0 120V0Z" fill="#0052D9" />
        </svg>

        {/* Right & bottom-right sweeping wave arcs */}
        <svg
          viewBox="0 0 1440 900"
          fill="none"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full"
        >
          <path
            d="M1190 0C1250 180 1350 310 1440 390V0H1190Z"
            fill="#DCEBFF"
            fillOpacity="0.8"
          />
          <path
            d="M1280 0C1330 130 1390 230 1440 290V0H1280Z"
            fill="#BEDAFF"
            fillOpacity="0.65"
          />
          <path
            d="M720 900C920 820 1160 660 1440 430V900H720Z"
            fill="#DCEBFF"
            fillOpacity="0.7"
          />
          <path
            d="M840 900C1040 830 1260 695 1440 530V900H840Z"
            fill="#0A66FF"
            fillOpacity="0.92"
          />
          <path
            d="M980 900C1150 855 1315 760 1440 645V900H980Z"
            fill="#0044C2"
          />
        </svg>

        {/* Subtle bottom-left light-blue wave under feature card */}
        <svg
          viewBox="0 0 1440 160"
          fill="none"
          preserveAspectRatio="none"
          className="hidden lg:block absolute bottom-0 left-0 w-full h-36"
        >
          <path
            d="M0 105C220 42 460 120 740 98C990 78 1220 40 1440 68V160H0V105Z"
            fill="#E3F0FF"
            fillOpacity="0.65"
          />
        </svg>
      </div>

      {/* Desktop Left-Side Full-Bleed Store Photo with seamless fade strictly past both people */}
      <div
        className="hidden lg:block pointer-events-none absolute top-0 left-0 bottom-0 w-[62%] xl:w-[60%] overflow-hidden"
        aria-hidden="true"
      >
        <ResilientImage
          src={heroImageUrl}
          alt={setting.storeName || 'Counter & showroom Turja Computer'}
          className="w-full h-full object-cover object-[42%_26%]"
          fallbackLabel={setting.storeName}
        />
        {/* Seamless right-edge feathered fade starts AFTER customer & employee */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(90deg, rgba(244,249,255,0) 0%, rgba(244,249,255,0) 68%, rgba(244,249,255,0.42) 81%, rgba(244,249,255,0.88) 92%, rgba(244,249,255,1) 100%)',
          }}
        />
        {/* Subtle top fade strictly along upper ceiling headroom */}
        <div
          className="absolute inset-x-0 top-0 h-20"
          style={{
            background:
              'linear-gradient(180deg, rgba(244,249,255,0.28) 0%, rgba(244,249,255,0) 100%)',
          }}
        />
        {/* Gentle bottom fade into the feature strip area */}
        <div
          className="absolute inset-x-0 bottom-0 h-24"
          style={{
            background:
              'linear-gradient(0deg, rgba(244,249,255,0.92) 0%, rgba(244,249,255,0.3) 55%, rgba(244,249,255,0) 100%)',
          }}
        />
      </div>

      {/* Floating Top Navbar */}
      <header className="relative z-30 w-full px-4 sm:px-6 lg:px-8 pt-3.5 sm:pt-5">
        <div className="max-w-[1260px] mx-auto bg-white/95 backdrop-blur-md rounded-full shadow-[0_8px_32px_rgba(15,23,42,0.08)] border border-white/90 px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-4">
          {/* Brand Lockup */}
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="flex items-center gap-2 sm:gap-2.5 shrink-0 cursor-pointer whitespace-nowrap"
            aria-label="Beranda Turja Computer"
          >
            <TurjaLogoMark className="w-9 h-6 sm:w-10 sm:h-7 shrink-0" />
            <span className="font-display text-[16px] sm:text-[18px] font-extrabold tracking-[-0.01em] text-[#0052D9] whitespace-nowrap">
              {setting.storeName || 'Turja Computer'}
            </span>
          </button>

          {/* Desktop Center Navigation (real working controls only) */}
          <nav className="hidden md:flex items-center gap-1 lg:gap-4" aria-label="Navigasi utama">
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#0052D9] text-white text-sm font-semibold shadow-[0_6px_16px_-6px_rgba(0,82,217,0.6)] hover:bg-[#0043B3] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Home className="w-4 h-4" />
              Beranda
            </button>
            <button
              type="button"
              onClick={onStart}
              disabled={totalQuestions === 0}
              className="px-3.5 py-2 text-sm font-semibold text-[#1E293B] hover:text-[#0052D9] transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              Survei
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('keunggulan')}
              className="px-3.5 py-2 text-sm font-semibold text-[#1E293B] hover:text-[#0052D9] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Keunggulan
            </button>
            {onOpenAdmin && (
              <button
                type="button"
                onClick={onOpenAdmin}
                className="px-3.5 py-2 text-sm font-semibold text-[#1E293B] hover:text-[#0052D9] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Admin Toko
              </button>
            )}
          </nav>

          {/* Desktop Right Outlined Pill CTA */}
          <div className="hidden md:flex items-center shrink-0">
            <button
              type="button"
              onClick={onStart}
              disabled={totalQuestions === 0}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-full border-[1.5px] border-[#0052D9] bg-white hover:bg-[#EBF3FF] text-[#0052D9] text-sm font-bold transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <BarChart3 className="w-4 h-4" strokeWidth={2.2} />
              Mulai Survei
              <ArrowRight className="w-4 h-4" strokeWidth={2.2} />
            </button>
          </div>

          {/* Mobile Hamburger Trigger */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-full text-[#0052D9] hover:bg-[#E6F0FF] transition-colors cursor-pointer shrink-0"
            aria-label={mobileMenuOpen ? 'Tutup menu' : 'Buka menu'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {/* Mobile Dropdown Menu */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, y: -8, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.98 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              className="md:hidden max-w-[1260px] mx-auto mt-2 bg-white rounded-2xl shadow-[0_14px_40px_rgba(15,23,42,0.12)] border border-[#E2E8F0] p-2.5 flex flex-col gap-1"
            >
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="w-full flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-[#E6F0FF] text-[#0052D9] text-sm font-semibold text-left cursor-pointer"
              >
                <Home className="w-4 h-4" />
                Beranda
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onStart();
                }}
                disabled={totalQuestions === 0}
                className="w-full flex items-center justify-between px-4 py-2.5 rounded-xl text-[#1E293B] hover:bg-[#F8FAFC] text-sm font-semibold text-left cursor-pointer disabled:opacity-50"
              >
                <span>Mulai Survei</span>
                <ArrowRight className="w-4 h-4 text-[#0052D9]" />
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('keunggulan')}
                className="w-full flex items-center gap-2.5 px-4 py-2.5 rounded-xl text-[#1E293B] hover:bg-[#F8FAFC] text-sm font-semibold text-left cursor-pointer"
              >
                Keunggulan
              </button>
              {onOpenAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenAdmin();
                  }}
                  className="w-full flex items-center gap-2.5 px-4 py-2.5 rounded-xl text-[#475569] hover:bg-[#F8FAFC] text-sm font-medium text-left border-t border-[#F1F5F9] mt-1 pt-3 cursor-pointer"
                >
                  <Lock className="w-4 h-4" />
                  Admin Toko
                </button>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Main Hero Area */}
      <div className="relative z-10 flex-1 flex flex-col justify-center w-full">
        {/* === DESKTOP HERO (Photo LEFT, Text RIGHT) === */}
        <div className="hidden lg:flex max-w-[1260px] w-full mx-auto px-8 py-10 xl:py-14 items-center justify-end">
          <div className="w-[48%] xl:w-[46%] flex flex-col items-start pl-4 xl:pl-8">
            <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#E3EEFF] border border-[#CFE1FF] text-[#0052D9] text-sm font-semibold mb-5">
              <ShieldCheck className="w-4 h-4" strokeWidth={2.3} />
              Selamat Datang
            </span>

            <div className="relative inline-block">
              <AccentSparkRays className="hidden sm:block absolute -top-6 -right-11 w-10 h-10 pointer-events-none" />
              <h1 className="font-display font-extrabold text-[clamp(2.65rem,4.3vw,3.85rem)] leading-[1.06] tracking-[-0.03em] text-[#0A1628] mb-0.5">
                {setting.welcomeTitle}
              </h1>
            </div>

            <p className="font-display font-extrabold text-[clamp(2.65rem,4.3vw,3.85rem)] leading-[1.08] tracking-[-0.03em] text-[#0052D9] mb-4">
              {setting.storeName}
            </p>

            {/* Clean short royal-blue accent bar matching mockup */}
            <span className="block w-14 h-1 rounded-full bg-[#0052D9] mb-5" aria-hidden="true" />

            <p className="text-[16.5px] xl:text-[17.5px] leading-[1.6] text-[#334155] max-w-[44ch] mb-8">
              {setting.welcomeSubtitle}
            </p>

            <div className="flex items-center gap-6">
              <motion.button
                type="button"
                onClick={onStart}
                disabled={totalQuestions === 0}
                animate={totalQuestions > 0 ? { scale: [1, 1.03, 1] } : undefined}
                transition={{
                  duration: 1.4,
                  repeat: Infinity,
                  repeatDelay: 2.2,
                  ease: 'easeInOut',
                }}
                whileHover={{ scale: 1.04, y: -1 }}
                whileTap={{ scale: 0.96 }}
                className="inline-flex items-center justify-center gap-2.5 px-7 py-3 text-[15.5px] font-semibold text-white bg-[#0052D9] hover:bg-[#0043B3] shadow-[0_12px_28px_-8px_rgba(0,82,217,0.55)] hover:shadow-[0_16px_32px_-8px_rgba(0,82,217,0.7)] rounded-full transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
              >
                <ClipboardCheck className="w-5 h-5" strokeWidth={2.1} />
                Mulai Survei
                <motion.span
                  animate={totalQuestions > 0 ? { x: [0, 4, 0] } : undefined}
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

              <span className="h-9 w-px bg-[#CBD5E1]" aria-hidden="true" />

              <div className="inline-flex items-center gap-2.5 text-[#1E293B]">
                <ShieldCheck className="w-6 h-6 text-[#0052D9] shrink-0" strokeWidth={2.2} />
                <span className="text-[13px] font-medium leading-[1.35] text-[#334155]">
                  Data &amp; hasil survei
                  <br />
                  rahasia internal
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* === MOBILE & TABLET HERO === */}
        <div className="lg:hidden relative w-full pt-4 pb-5">
          {/* Native 4:3 Photo preserving full headroom and both faces */}
          <div className="relative w-full aspect-[4/3] max-h-[340px] sm:max-h-[400px] overflow-hidden">
            <ResilientImage
              src={heroImageUrl}
              alt={setting.storeName || 'Counter & showroom Turja Computer'}
              className="w-full h-full object-cover object-center"
              fallbackLabel={setting.storeName}
            />
            <div
              className="absolute inset-x-0 bottom-0 h-12"
              style={{
                background:
                  'linear-gradient(0deg, rgba(244,249,255,1) 0%, rgba(244,249,255,0.45) 55%, rgba(244,249,255,0) 100%)',
              }}
            />
          </div>

          {/* Centered Hero Copy Block */}
          <div className="relative z-10 -mt-5 px-5 sm:px-8 flex flex-col items-center text-center">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#E3EEFF] border border-[#CFE1FF] text-[#0052D9] text-[13px] font-semibold mb-3.5 shadow-sm">
              <ShieldCheck className="w-3.5 h-3.5" strokeWidth={2.3} />
              Selamat Datang
            </span>

            <div className="relative inline-block">
              <AccentSparkRays className="absolute -top-4 -right-8 w-7 h-7 pointer-events-none" />
              <h1 className="font-display font-extrabold text-[clamp(2rem,8.2vw,2.75rem)] leading-[1.06] tracking-[-0.03em] text-[#0A1628] mb-0.5">
                {setting.welcomeTitle}
              </h1>
            </div>

            <p className="font-display font-extrabold text-[clamp(2rem,8.2vw,2.75rem)] leading-[1.08] tracking-[-0.03em] text-[#0052D9] mb-3.5">
              {setting.storeName}
            </p>

            <span className="block w-12 h-1 rounded-full bg-[#0052D9] mb-4" aria-hidden="true" />

            <p className="text-[14.5px] sm:text-[15.5px] leading-[1.6] text-[#334155] max-w-[44ch] mb-6">
              {setting.welcomeSubtitle}
            </p>

            <motion.button
              type="button"
              onClick={onStart}
              disabled={totalQuestions === 0}
              animate={totalQuestions > 0 ? { scale: [1, 1.03, 1] } : undefined}
              transition={{
                duration: 1.4,
                repeat: Infinity,
                repeatDelay: 2.2,
                ease: 'easeInOut',
              }}
              whileTap={{ scale: 0.96 }}
              className="w-full max-w-[270px] inline-flex items-center justify-center gap-2.5 px-8 py-3.5 text-[16px] font-bold text-white bg-gradient-to-r from-[#0052D9] to-[#0A66FF] hover:from-[#0043B3] hover:to-[#0052D9] shadow-[0_12px_28px_-6px_rgba(0,82,217,0.55)] rounded-full transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              <ClipboardCheck className="w-5 h-5" strokeWidth={2.1} />
              Mulai Survei
              <motion.span
                animate={totalQuestions > 0 ? { x: [0, 4, 0] } : undefined}
                transition={{
                  duration: 1.4,
                  repeat: Infinity,
                  repeatDelay: 0.9,
                  ease: 'easeInOut',
                }}
                className="inline-flex"
              >
                <ArrowRight className="w-5 h-5" />
              </motion.span>
            </motion.button>

            <div className="w-full max-w-[360px] flex items-center gap-3 mt-5">
              <span className="h-px flex-1 bg-[#CBD5E1]" aria-hidden="true" />
              <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#334155] whitespace-nowrap">
                <ShieldCheck className="w-4 h-4 text-[#0052D9]" strokeWidth={2.2} />
                Data &amp; hasil survei rahasia internal
              </span>
              <span className="h-px flex-1 bg-[#CBD5E1]" aria-hidden="true" />
            </div>
          </div>
        </div>
      </div>

      {/* Bottom 4-Feature Strip */}
      <div id="keunggulan" className="relative z-20 w-full mt-auto px-4 sm:px-6 lg:px-8 pb-6 sm:pb-8">
        {/* Desktop unified rounded white card strip */}
        <div className="hidden lg:grid max-w-[1260px] mx-auto grid-cols-4 divide-x divide-[#E2E8F0] bg-white/98 backdrop-blur-sm rounded-[26px] shadow-[0_16px_48px_rgba(15,23,42,0.08)] border border-[#E6EEF8] py-5 px-2">
          {FEATURES.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="flex items-center gap-4 px-6">
                <div className="w-12 h-12 rounded-full bg-[#EBF3FF] flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5 text-[#0052D9]" strokeWidth={2.1} />
                </div>
                <div className="min-w-0">
                  <h2 className="font-display text-[15px] font-bold text-[#0A1628] leading-snug">
                    {item.title}
                  </h2>
                  <p className="text-[12.5px] leading-[1.4] text-[#64748B]">
                    {item.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Mobile & Tablet 2x2 white rounded cards grid */}
        <div className="grid lg:hidden grid-cols-2 gap-3 sm:gap-4 max-w-[680px] mx-auto">
          {FEATURES.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="bg-white/95 rounded-2xl shadow-[0_8px_24px_rgba(15,23,42,0.06)] border border-[#EAF1FB] p-3.5 sm:p-4 flex items-center gap-2.5 sm:gap-3"
              >
                <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#EBF3FF] flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4 sm:w-5 sm:h-5 text-[#0052D9]" strokeWidth={2.1} />
                </div>
                <div className="min-w-0">
                  <h2 className="font-display text-[12.5px] sm:text-[13.5px] font-bold text-[#0A1628] leading-tight">
                    {item.title}
                  </h2>
                  <p className="text-[11px] sm:text-[12px] leading-[1.35] text-[#64748B] mt-0.5">
                    {item.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
