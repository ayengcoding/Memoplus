import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';

interface Slide {
  title: string;
  description: string;
  image: string;
  variant: 'light-dark-wave' | 'full-dark' | 'light-soft-wave';
}

const SLIDES: Slide[] = [
  {
    title: 'Zero - Knowledge Vault',
    description:
      'Your passwords, IDs, and secrets are encrypted locally on your device before anything ever touches the cloud.',
    image: '/onboarding-zero-knowledge.png',
    variant: 'light-dark-wave',
  },
  {
    title: 'Private Digital Notepad',
    description:
      'Capture sensitive notes, recovery codes, and documents with end-to-end encryption and instant offline access.',
    image: '/onboarding-private-notepad.png',
    variant: 'full-dark',
  },
  {
    title: 'Always Under Your Control',
    description:
      'Only you hold the master key. Unlock fast, stay organized, and keep your digital life completely private.',
    image: '/onboarding-under-control.png',
    variant: 'light-soft-wave',
  },
];

export const OnboardingScreen: React.FC = () => {
  const [step, setStep] = useState(0);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);
  const navigate = useNavigate();

  const finishOnboarding = (target: '/login' | '/register' = '/login') => {
    localStorage.setItem('memoplus_onboarded', '1');
    navigate(target, { replace: true });
  };

  const handleNext = () => {
    if (step < SLIDES.length - 1) {
      setStep((s) => s + 1);
    } else {
      finishOnboarding('/login');
    }
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchStartX(e.touches[0].clientX);
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX === null) return;
    const diff = touchStartX - e.changedTouches[0].clientX;
    if (diff > 50 && step < SLIDES.length - 1) {
      setStep((s) => s + 1);
    } else if (diff < -50 && step > 0) {
      setStep((s) => s - 1);
    }
    setTouchStartX(null);
  };

  const slide = SLIDES[step];
  const isLast = step === SLIDES.length - 1;
  const isLightTop = slide.variant !== 'full-dark';
  const isDarkBottom = slide.variant !== 'light-soft-wave';

  return (
    <div
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className={`min-h-screen flex flex-col justify-between select-none transition-colors duration-300 ${isLightTop
          ? 'bg-[#F8F9FC]'
          : 'bg-gradient-to-b from-[#160D3D] via-[#1C124D] to-[#120A33]'
        }`}
    >
      {/* Top Bar */}
      <div
        className="flex items-center justify-between gap-4 px-7"
        style={{
          paddingTop: 'max(2.75rem, calc(env(safe-area-inset-top) + 1.25rem))',
        }}
      >
        <div className="flex items-center gap-2">
          {SLIDES.map((_, idx) => (
            <button
              key={idx}
              type="button"
              aria-label={`Slide ${idx + 1}`}
              onClick={() => setStep(idx)}
              className={`h-1.5 rounded-full transition-all duration-300 ${idx === step
                  ? 'w-8 bg-indigo-500'
                  : isLightTop
                    ? 'w-6 bg-indigo-950/15'
                    : 'w-6 bg-white/20'
                }`}
            />
          ))}
        </div>
        <button
          type="button"
          onClick={() => finishOnboarding('/login')}
          className={`text-sm font-semibold transition-colors px-2 py-1 ${isLightTop
              ? 'text-indigo-950/60 hover:text-indigo-950'
              : 'text-indigo-200/75 hover:text-white'
            }`}
        >
          Skip
        </button>
      </div>

      {/* Illustration */}
      <div
        className={`flex items-end justify-center px-6 relative z-0 ${slide.variant === 'full-dark'
            ? 'pt-2 pb-6'
            : slide.variant === 'light-dark-wave'
              ? 'pt-8 -mb-16'
              : 'pt-4 -mb-16'
          }`}
      >
        <img
          key={step}
          src={slide.image}
          alt={slide.title}
          className="w-72 h-72 sm:w-80 sm:h-80 object-contain drop-shadow-[0_16px_28px_rgba(79,70,229,0.22)] animate-in fade-in duration-300"
        />
      </div>

      {/* Bottom Wave + Content */}
      <div className="relative z-10 flex-1 flex flex-col">
        {slide.variant !== 'full-dark' && (
          <svg
            viewBox="0 0 1440 120"
            preserveAspectRatio="none"
            className="w-full h-16 block -mb-px"
          >
            <path
              d="M0,64 C320,120 640,0 960,56 C1200,98 1340,72 1440,48 L1440,120 L0,120 Z"
              fill={slide.variant === 'light-dark-wave' ? '#191046' : '#EFEAFF'}
            />
          </svg>
        )}

        <div
          className={`px-7 pt-3 flex-1 flex flex-col justify-between ${slide.variant === 'light-dark-wave'
              ? 'bg-[#191046] text-white'
              : slide.variant === 'light-soft-wave'
                ? 'bg-[#EFEAFF] text-[#160D3D]'
                : 'text-white'
            }`}
          style={{
            paddingBottom: 'max(2.75rem, calc(env(safe-area-inset-bottom) + 1.25rem))',
          }}
        >
          <div className="w-full max-w-sm mx-auto flex-1 flex flex-col justify-between">
            <div className="text-left space-y-2.5">
              <h1 className="text-3xl font-bold tracking-tight leading-tight">
                {slide.title}
              </h1>
              <p
                className={`text-base leading-relaxed ${isDarkBottom ? 'text-indigo-100/75' : 'text-indigo-950/70'
                  }`}
              >
                {slide.description}
              </p>
            </div>

            <div className="space-y-4 pt-4">
              <div className="flex items-center justify-between">
                {/* Dots */}
                <div className="flex items-center gap-2">
                  {SLIDES.map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      aria-label={`Go to slide ${idx + 1}`}
                      onClick={() => setStep(idx)}
                      className={`h-2.5 w-2.5 rounded-full transition-all duration-300 ${idx === step
                          ? 'bg-indigo-500 scale-110'
                          : isDarkBottom
                            ? 'bg-white/25'
                            : 'bg-indigo-950/20'
                        }`}
                    />
                  ))}
                </div>

                {/* Pill CTA */}
                <button
                  type="button"
                  onClick={handleNext}
                  className="py-3 px-7 rounded-full bg-indigo-600 hover:bg-indigo-500 active:scale-[0.98] text-white font-semibold text-base shadow-lg shadow-indigo-600/35 transition-all flex items-center gap-1.5"
                >
                  <span>{isLast ? 'Get Started' : 'Next'}</span>
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>

              <div className="h-6 text-center">
                {isLast && (
                  <button
                    type="button"
                    onClick={() => finishOnboarding('/register')}
                    className="text-sm font-semibold text-indigo-600 hover:text-indigo-500 transition-colors"
                  >
                    Create a new account
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
