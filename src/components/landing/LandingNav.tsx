'use client';

import { useMotionValueEvent, useScroll } from 'motion/react';
import { LogIn, Menu } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { ButtonLink } from '@/components/ui/Button';
import { SlideOverDrawer } from '@/components/ui/SlideOverDrawer';

const NAV_LINKS = [
  { href: '#cara-kerja', label: 'Cara Kerja' },
  { href: '#divisi', label: 'Divisi' },
  { href: '#peran', label: 'Peran' },
  { href: '#keamanan', label: 'Keamanan' },
];

export function LandingNav({
  isLoggedIn,
  homeHref,
}: {
  isLoggedIn: boolean;
  homeHref: string;
}) {
  const { scrollY } = useScroll();
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useMotionValueEvent(scrollY, 'change', (latest) => {
    setScrolled(latest > 24);
  });

  return (
    <>
      <header
        className={`sticky top-0 z-40 transition-colors duration-200 ${
          scrolled
            ? 'border-b border-line bg-canvas/85 backdrop-blur-md'
            : 'border-b border-transparent bg-transparent'
        }`}
      >
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-pine font-display text-base font-bold text-honey shadow-soft">
              K
            </div>
            <div className="leading-tight">
              <span className="block font-display text-sm font-bold text-ink">
                KPBS Pangalengan
              </span>
              <span className="block text-[11px] text-ink-3">
                Sistem KPI MBO
              </span>
            </div>
          </Link>

          <nav
            aria-label="Navigasi beranda"
            className="hidden items-center gap-6 md:flex"
          >
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="group relative py-1 text-sm font-medium text-ink-2 transition-colors hover:text-ink"
              >
                <span>{link.label}</span>
                <span className="absolute right-0 bottom-0 left-0 h-0.5 origin-left scale-x-0 rounded-full bg-brand transition-transform duration-200 group-hover:scale-x-100" />
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <ButtonLink
              href={isLoggedIn ? homeHref : '/login'}
              variant="primary"
              size="sm"
              icon={LogIn}
              className="hidden sm:inline-flex"
            >
              {isLoggedIn ? 'Buka Dashboard' : 'Masuk'}
            </ButtonLink>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Buka menu beranda"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-surface text-ink md:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      <SlideOverDrawer
        open={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        title="Menu Beranda"
        subtitle="Sistem KPI MBO KPBS Pangalengan"
      >
        <div className="space-y-2">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={() => setMobileMenuOpen(false)}
              className="flex min-h-[44px] items-center rounded-xl border border-line bg-canvas px-4 text-sm font-semibold text-ink"
            >
              {link.label}
            </a>
          ))}
          <div className="pt-3">
            <ButtonLink
              href={isLoggedIn ? homeHref : '/login'}
              variant="primary"
              icon={LogIn}
              fullWidth
            >
              {isLoggedIn ? 'Buka Dashboard' : 'Masuk ke Sistem'}
            </ButtonLink>
          </div>
        </div>
      </SlideOverDrawer>
    </>
  );
}
