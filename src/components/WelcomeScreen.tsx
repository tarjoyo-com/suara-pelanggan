import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  Award,
  Handshake,
  Headphones,
  Home,
  Laptop,
  Lock,
  Menu,
  ShieldCheck,
  X,
} from 'lucide-react';
import { HERO_IMAGE_URL, LEGACY_DEFAULT_HERO_IMAGE_URL } from '../data/defaultSurvey';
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
    icon: Laptop,
    title: 'Produk Lengkap',
    description: 'Laptop, Komputer, Printer dan lainnya',
  },
  {
    icon: ShieldCheck,
    title: 'Pelayanan Profesional',
    description: 'Solusi terbaik untuk Anda',
  },
  {
    icon: Headphones,
    title: 'Dukungan Penuh',
    description: 'Tim kami siap membantu',
  },
  {
    icon: Award,
    title: 'Terpercaya',
    description: 'Kualitas dan kepuasan pelanggan adalah prioritas kami',
  },
] as const;

function TurjaLogoMark({ className = 'w-8 h-6' }: { className?: string }) {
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

function BrushUnderline({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 320 18"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      preserveAspectRatio="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M4 12.5C68 5.2 186 2.8 316 10.5C242 9.4 126 11.2 12 16C7.5 16.2 3.8 14.3 4 12.5Z"
        fill="url(#tc-brush-gradient)"
      />
      <defs>
        <linearGradient id="tc-brush-gradient" x1="4" y1="10" x2="316" y2="10" gradientUnits="userSpaceOnUse">
          <stop stopColor="#0052D9" />
          <stop offset="0.7" stopColor="#2563EB" />
          <stop offset="1" stopColor="#60A5FA" stopOpacity="0.65" />
        </linearGradient>
      </defs>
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
    !rawHeroUrl || rawHeroUrl === LEGACY_DEFAULT_HERO_IMAGE_URL ? HERO_IMAGE_URL : rawHeroUrl;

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
    <div className="relative min-h-screen w-full overflow-x-clip flex flex-col justify-between bg-[#F4F8FF]">
      {/* SVG Clip Path for organic curved hero photo on desktop */}
      <svg width="0" height="0" className="absolute" aria-hidden="true">
        <defs>
          <clipPath id="tc-desktop-hero-clip" clipPathUnits="objectBoundingBox">
            <path d="M 0.30,0 L 1,0 L 1,1 L 0.14,1 C 0.02,0.82 0.00,0.68 0.09,0.47 C 0.17,0.28 0.24,0.12 0.30,0 Z" />
          </clipPath>
        </defs>
      </svg>

      {/* Subtle diagonal soft-blue background washes (desktop) */}
      <div
        className="pointer-events-none absolute inset-0 overflow-hidden"
        aria-hidden="true"
      >
        <div
          className="hidden lg:block absolute -top-24 -left-20 w-[68%] h-[115%] bg-gradient-to-br from-[#E4EEFF]/80 via-[#EEF5FF]/70 to-transparent"
          style={{ clipPath: 'polygon(0 0, 56% 0, 26% 100%, 0 100%)' }}
        />
        <svg
          viewBox="0 0 1440 900"
          fill="none"
          preserveAspectRatio="none"
          className="hidden lg:block absolute inset-0 w-full h-full"
        >
          <path
            d="M0 120C220 340 430 620 760 760C1010 860 1240 830 1440 760V900H0V120Z"
            fill="#E8F1FF"
            fillOpacity="0.6"
          />
          <path
            d="M960 0C870 180 760 390 660 540C590 645 645 770 790 830L1440 830V0H960Z"
            fill="#DCEAFF"
            fillOpacity="0.7"
          />
        </svg>

        {/* Subtle blue curved swoosh on far left edge */}
        <svg
          viewBox="0 0 160 520"
          fill="none"
          className="hidden lg:block absolute left-0 top-[14%] w-28 h-[420px]"
        >
          <path
            d="M-20 0C72 95 92 225 48 345C22 415 -8 465 -20 520V0Z"
            fill="url(#tc-left-swoosh)"
            fillOpacity="0.22"
          />
          <defs>
            <linearGradient id="tc-left-swoosh" x1="0" y1="0" x2="90" y2="380" gradientUnits="userSpaceOnUse">
              <stop stopColor="#60A5FA" />
              <stop offset="1" stopColor="#DBEAFE" stopOpacity="0" />
            </linearGradient>
          </defs>
        </svg>
      </div>

      {/* Desktop Right-Side Sweeping Hero Photo + Royal Blue Right Crest */}
      <div
        className="hidden lg:block pointer-events-none absolute top-0 right-0 bottom-0 w-[56%] xl:w-[55%] overflow-hidden"
        aria-hidden="true"
      >
        <div
          className="w-full h-full"
          style={{ clipPath: 'url(#tc-desktop-hero-clip)' }}
        >
          <ResilientImage
            src={heroImageUrl}
            alt={setting.storeName || 'Counter & showroom Turja Computer'}
            className="w-full h-full object-cover object-[42%_22%]"
            fallbackLabel={setting.storeName}
          />
          {/* Subtle top-left soft vignette so navbar stays ultra legible */}
          <div className="absolute inset-0 bg-gradient-to-b from-white/30 via-transparent to-[#0044B8]/15" />
        </div>

        {/* Vibrant royal blue right-edge accent blob matching mockup */}
        <svg
          viewBox="0 0 260 560"
          fill="none"
          className="absolute right-0 top-[6%] w-20 xl:w-24 h-[52%]"
        >
          <path
            d="M260 0C160 22 62 96 52 198C42 308 118 395 162 470C188 514 226 544 260 560V0Z"
            fill="url(#tc-right-blob)"
          />
          <defs>
            <linearGradient id="tc-right-blob" x1="52" y1="0" x2="260" y2="540" gradientUnits="userSpaceOnUse">
              <stop stopColor="#0066FF" />
              <stop offset="1" stopColor="#0044B8" />
            </linearGradient>
          </defs>
        </svg>
      </div>

      {/* Floating Top Navbar */}
      <header className="relative z-30 w-full px-4 sm:px-6 lg:px-8 pt-3.5 sm:pt-5">
        <div className="max-w-[1260px] mx-auto bg-white/95 backdrop-blur-md rounded-full shadow-[0_8px_32px_rgba(15,23,42,0.07)] border border-white/90 px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-4">
          {/* Brand Lockup */}
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="flex items-center gap-2 sm:gap-2.5 shrink-0 cursor-pointer whitespace-nowrap"
            aria-label="Beranda Turja Computer"
          >
            <TurjaLogoMark className="w-9 h-6 sm:w-10 sm:h-7 shrink-0" />
            <span className="font-display text-[15px] sm:text-[17px] font-extrabold tracking-[0.02em] text-[#0052D9] whitespace-nowrap">
              {(setting.storeName || 'Turja Computer').toUpperCase()}
            </span>
          </button>

          {/* Desktop Navigation (real working controls only) */}
          <nav className="hidden md:flex items-center gap-2 lg:gap-4" aria-label="Navigasi utama">
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#0052D9] text-white text-sm font-semibold shadow-[0_6px_16px_-6px_rgba(0,82,217,0.65)] hover:bg-[#0043B3] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Home className="w-4 h-4" />
              Beranda
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('keunggulan')}
              className="px-3.5 py-2 text-sm font-semibold text-[#1E293B] hover:text-[#0052D9] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Keunggulan
            </button>
            <button
              type="button"
              onClick={onStart}
              disabled={totalQuestions === 0}
              className="px-3.5 py-2 text-sm font-semibold text-[#1E293B] hover:text-[#0052D9] transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              Survei
            </button>
          </nav>

          {/* Desktop Right Action */}
          <div className="hidden md:flex items-center shrink-0">
            {onOpenAdmin && (
              <button
                type="button"
                onClick={onOpenAdmin}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-medium text-[#334155] bg-[#F1F5F9] hover:bg-[#E6F0FF] hover:text-[#0052D9] border border-[#E2E8F0] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Lock className="w-3.5 h-3.5" />
                Admin Toko
              </button>
            )}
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
        {/* === DESKTOP HERO === */}
        <div className="hidden lg:flex max-w-[1260px] w-full mx-auto px-8 py-10 xl:py-14 items-center">
          <div className="w-[48%] xl:w-[46%] flex flex-col items-start pr-6">
            <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#E6F0FF] border border-[#CFE0FF] text-[#0052D9] text-sm font-semibold mb-5">
              <Handshake className="w-4 h-4" strokeWidth={2.2} />
              Selamat Datang
            </span>

            <h1 className="font-display font-extrabold text-[clamp(2.65rem,4.4vw,3.9rem)] leading-[1.06] tracking-[-0.03em] text-[#0A1628] mb-1">
              {setting.welcomeTitle}
            </h1>
            <div className="relative inline-block mb-6">
              <p className="font-display font-extrabold text-[clamp(2.65rem,4.4vw,3.9rem)] leading-[1.08] tracking-[-0.03em] text-[#0052D9]">
                {setting.storeName}
              </p>
              <BrushUnderline className="absolute -bottom-2.5 left-1 right-0 w-[98%] h-4 pointer-events-none" />
            </div>

            <p className="text-[16.5px] xl:text-[17.5px] leading-[1.6] text-[#334155] max-w-[44ch] mb-9">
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
                className="inline-flex items-center justify-center gap-2.5 px-8 py-3 text-[15.5px] font-semibold text-white bg-[#0052D9] hover:bg-[#0043B3] shadow-[0_12px_28px_-8px_rgba(0,82,217,0.55)] hover:shadow-[0_16px_32px_-8px_rgba(0,82,217,0.7)] rounded-full transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
              >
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
                <ShieldCheck className="w-6 h-6 text-[#0052D9] shrink-0" strokeWidth={2.1} />
                <span className="text-[13px] font-medium leading-[1.3] text-[#334155]">
                  Data Anda Aman
                  <br />
                  dan Terjaga
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* === MOBILE & TABLET HERO (faithful to mobile mockup) === */}
        <div className="lg:hidden relative w-full pt-5 pb-4 overflow-x-clip">
          {/* Decorative blue crest at top-right */}
          <svg
            viewBox="0 0 120 120"
            fill="none"
            className="pointer-events-none absolute -top-4 right-0 w-24 h-24"
            aria-hidden="true"
          >
            <path d="M120 0H20C45 40 76 74 120 82V0Z" fill="#0066FF" />
          </svg>

          {/* Headline Block */}
          <div className="relative z-10 px-5 sm:px-8">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#E6F0FF] border border-[#CFE0FF] text-[#0052D9] text-[13px] font-semibold mb-3.5">
              <Handshake className="w-3.5 h-3.5" strokeWidth={2.2} />
              Selamat Datang
            </span>

            <h1 className="font-display font-extrabold text-[clamp(1.9rem,7.8vw,2.6rem)] leading-[1.06] tracking-[-0.03em] text-[#0A1628] mb-0.5">
              {setting.welcomeTitle}
            </h1>
            <div className="relative inline-block mb-4">
              <p className="font-display font-extrabold text-[clamp(1.9rem,7.8vw,2.6rem)] leading-[1.08] tracking-[-0.03em] text-[#0052D9]">
                {setting.storeName}
              </p>
              <BrushUnderline className="absolute -bottom-2 left-1 right-0 w-[96%] h-3 pointer-events-none" />
            </div>
          </div>

          {/* Split Subtitle + Curved Right Photo (stacks below 360px for legibility) */}
          <div className="relative mt-2 min-h-[210px] sm:min-h-[260px] flex flex-col min-[360px]:flex-row items-stretch">
            <div className="relative z-10 min-[360px]:w-[48%] px-5 min-[360px]:pr-2 sm:pl-8 pb-8 min-[360px]:pb-10 pt-2 flex flex-col justify-center">
              <p className="text-[13.5px] sm:text-[15px] leading-[1.52] text-[#1E293B]">
                {setting.welcomeSubtitle}
              </p>
            </div>

            <div className="relative min-[360px]:w-[52%] min-h-[195px] sm:min-h-[250px] pl-5 min-[360px]:pl-0">
              <div className="relative w-full h-full overflow-hidden rounded-tl-[68px] sm:rounded-tl-[96px] shadow-[-6px_6px_22px_rgba(0,82,217,0.12)]">
                <ResilientImage
                  src={heroImageUrl}
                  alt={setting.storeName || 'Counter & showroom Turja Computer'}
                  className="w-full h-full object-cover object-[45%_20%]"
                  fallbackLabel={setting.storeName}
                />
              </div>
            </div>
          </div>

          {/* Sweeping white-and-blue ribbon divider beneath hero photo */}
          <svg
            viewBox="0 0 430 64"
            fill="none"
            preserveAspectRatio="none"
            className="relative z-20 -mt-12 w-full h-14 sm:h-16 pointer-events-none"
            aria-hidden="true"
          >
            <path
              d="M0 10C105 54 225 46 315 26C365 15 402 4 430 0V64H0V10Z"
              fill="#DBEAFE"
            />
            <path
              d="M0 16C115 62 248 48 335 28C378 18 408 10 430 6V64H0V16Z"
              fill="#0066FF"
            />
            <path
              d="M0 30C125 68 258 58 352 40C390 32 414 26 430 22V64H0V30Z"
              fill="#F4F8FF"
            />
          </svg>

          {/* Centered Prominent Mobile CTA + Trust Row */}
          <div className="relative z-20 px-5 sm:px-8 -mt-1 flex flex-col items-center">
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
              className="w-full max-w-[260px] inline-flex items-center justify-center gap-3 px-8 py-3.5 text-[17px] font-bold text-white bg-gradient-to-r from-[#0052D9] to-[#0A66FF] hover:from-[#0043B3] hover:to-[#0052D9] shadow-[0_12px_28px_-6px_rgba(0,82,217,0.55)] rounded-full transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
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

            <div className="w-full max-w-[360px] flex items-center gap-3 mt-5 mb-2">
              <span className="h-px flex-1 bg-[#CBD5E1]" aria-hidden="true" />
              <span className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#1E293B] whitespace-nowrap">
                <ShieldCheck className="w-4 h-4 text-[#0052D9]" strokeWidth={2.2} />
                Data Anda Aman dan Terjaga
              </span>
              <span className="h-px flex-1 bg-[#CBD5E1]" aria-hidden="true" />
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Features Strip + Sweeping Blue Wave */}
      <div id="keunggulan" className="relative z-20 w-full mt-auto">
        <div className="max-w-[1260px] mx-auto px-4 sm:px-6 lg:px-8 pb-5 sm:pb-6 lg:pb-8">
          {/* Desktop unified rounded white card strip */}
          <div className="hidden lg:grid grid-cols-4 divide-x divide-[#E2E8F0] bg-white/98 backdrop-blur-sm rounded-[26px] shadow-[0_16px_48px_rgba(15,23,42,0.08)] border border-[#E6EEF8] py-5 px-2">
            {FEATURES.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="flex items-start gap-3.5 px-6">
                  <div className="w-10 h-10 rounded-xl bg-[#EBF3FF] flex items-center justify-center shrink-0 mt-0.5">
                    <Icon className="w-5 h-5 text-[#0052D9]" strokeWidth={2} />
                  </div>
                  <div className="min-w-0">
                    <h2 className="font-display text-[14.5px] font-bold text-[#0F172A] leading-snug mb-0.5">
                      {item.title}
                    </h2>
                    <p className="text-[12.5px] leading-[1.45] text-[#475569]">
                      {item.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Mobile & Tablet 2x2 white rounded cards grid */}
          <div className="grid lg:hidden grid-cols-2 gap-3 sm:gap-4 mt-2">
            {FEATURES.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="bg-white rounded-2xl shadow-[0_8px_24px_rgba(15,23,42,0.06)] border border-[#EAF1FB] p-3.5 sm:p-4 flex items-start gap-2.5 sm:gap-3"
                >
                  <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-[#EBF3FF] flex items-center justify-center shrink-0 mt-0.5">
                    <Icon className="w-4 h-4 sm:w-5 sm:h-5 text-[#0052D9]" strokeWidth={2} />
                  </div>
                  <div className="min-w-0">
                    <h2 className="font-display text-[12.5px] sm:text-[13.5px] font-bold text-[#0F172A] leading-tight mb-0.5">
                      {item.title}
                    </h2>
                    <p className="text-[11px] sm:text-[12px] leading-[1.38] text-[#475569]">
                      {item.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Bottom Sweeping Layered Royal Blue Wave */}
        <svg
          viewBox="0 0 1440 100"
          fill="none"
          preserveAspectRatio="none"
          className="block w-full h-12 sm:h-14 lg:h-16 -mt-3 pointer-events-none"
          aria-hidden="true"
        >
          <path
            d="M0 36C240 8 480 68 780 56C1060 44 1280 8 1440 22V100H0V36Z"
            fill="#1D7BFF"
            fillOpacity="0.88"
          />
          <path
            d="M0 48C260 22 520 78 830 66C1110 55 1300 26 1440 42V100H0V48Z"
            fill="#0052D9"
          />
          <path
            d="M0 68C300 50 610 92 940 78C1180 68 1340 50 1440 60V100H0V68Z"
            fill="#003EB3"
            fillOpacity="0.72"
          />
        </svg>
      </div>
    </div>
  );
}
