'use client';

export function HillsBackdrop({
  tone = 'light',
  className = '',
}: {
  tone?: 'dark' | 'light';
  className?: string;
}) {
  const colors =
    tone === 'dark'
      ? {
          back: '#173E34',
          mid: '#1F5F4A',
          front: '#2B6E57',
          opBack: 0.45,
          opMid: 0.35,
          opFront: 0.25,
        }
      : {
          back: '#DCE8E1',
          mid: '#C4DED2',
          front: '#E6F1EC',
          opBack: 0.65,
          opMid: 0.55,
          opFront: 0.75,
        };

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-x-0 bottom-0 overflow-hidden ${className}`}
    >
      <div className="relative h-28 w-full sm:h-36">
        <svg
          viewBox="0 0 1200 120"
          preserveAspectRatio="none"
          style={{ animationDuration: '70s' }}
          className="animate-drift absolute bottom-0 left-0 h-full w-[200%]"
        >
          <path
            d="M0,64 C150,20 300,90 450,55 C600,20 750,85 900,50 C1050,15 1125,60 1200,48 L1200,120 L0,120 Z"
            fill={colors.back}
            fillOpacity={colors.opBack}
          />
        </svg>

        <svg
          viewBox="0 0 1200 120"
          preserveAspectRatio="none"
          style={{ animationDuration: '50s' }}
          className="animate-drift absolute bottom-0 left-0 h-full w-[200%]"
        >
          <path
            d="M0,78 C180,40 340,105 520,72 C700,40 860,98 1040,68 C1120,54 1165,75 1200,66 L1200,120 L0,120 Z"
            fill={colors.mid}
            fillOpacity={colors.opMid}
          />
        </svg>

        <svg
          viewBox="0 0 1200 120"
          preserveAspectRatio="none"
          style={{ animationDuration: '36s' }}
          className="animate-drift absolute bottom-0 left-0 h-full w-[200%]"
        >
          <path
            d="M0,92 C200,65 400,115 600,86 C800,58 1000,108 1200,84 L1200,120 L0,120 Z"
            fill={colors.front}
            fillOpacity={colors.opFront}
          />
        </svg>
      </div>
    </div>
  );
}
