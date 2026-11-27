'use client';

import type { DataMode } from '@/lib/types';
import { CtaFooter } from './CtaFooter';
import { DivisionsSection } from './DivisionsSection';
import { HeroSection } from './HeroSection';
import { LandingNav } from './LandingNav';
import { MboSimulator } from './MboSimulator';
import { RolesSection } from './RolesSection';
import { StatsStrip } from './StatsStrip';
import { TrustSection } from './TrustSection';
import { WorkflowSection } from './WorkflowSection';

export function LandingPage({
  isLoggedIn,
  homeHref,
  stats,
}: {
  isLoggedIn: boolean;
  homeHref: string;
  stats: {
    totalKaryawan: number;
    totalIndikator: number;
    totalLokasi: number;
    totalDivisi: number;
    dataMode: DataMode;
    activePeriod: string;
  };
}) {
  return (
    <div className="min-h-dvh bg-canvas text-ink">
      <LandingNav isLoggedIn={isLoggedIn} homeHref={homeHref} />
      <main>
        <HeroSection isLoggedIn={isLoggedIn} homeHref={homeHref} />
        <StatsStrip
          totalDivisi={stats.totalDivisi}
          totalIndikator={stats.totalIndikator}
          totalKaryawan={stats.totalKaryawan}
          totalLokasi={stats.totalLokasi}
        />
        <MboSimulator />
        <DivisionsSection />
        <WorkflowSection />
        <RolesSection />
        <TrustSection />
      </main>
      <CtaFooter
        isLoggedIn={isLoggedIn}
        homeHref={homeHref}
        activePeriod={stats.activePeriod}
        dataMode={stats.dataMode}
      />
    </div>
  );
}
