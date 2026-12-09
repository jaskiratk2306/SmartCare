export type FallbackVariant = "wheat" | "truck" | "qr" | "chart";

interface SvgFallbackProps {
  variant: FallbackVariant;
  className?: string;
}

export function WheatStalksSvg({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 240 160"
      fill="none"
      aria-hidden="true"
      className={className ?? "h-full w-full"}
    >
      <rect width="240" height="160" rx="12" fill="#14532D" />
      <path d="M0 120 Q60 100 120 120 T240 120 L240 160 L0 160 Z" fill="#166534" />
      <g stroke="#FBBF24" strokeWidth="3" strokeLinecap="round">
        <path d="M80 130 L80 42" />
        <path d="M80 60 L66 48 M80 76 L66 64 M80 92 L66 80" />
        <path d="M80 60 L94 48 M80 76 L94 64 M80 92 L94 80" />
        <path d="M120 130 L120 32" />
        <path d="M120 50 L105 38 M120 68 L105 56 M120 86 L105 74" />
        <path d="M120 50 L135 38 M120 68 L135 56 M120 86 L135 74" />
        <path d="M160 130 L160 46" />
        <path d="M160 64 L146 52 M160 80 L146 68 M160 96 L146 84" />
        <path d="M160 64 L174 52 M160 80 L174 68 M160 96 L174 84" />
      </g>
    </svg>
  );
}

export function TruckSvg({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 240 160"
      fill="none"
      aria-hidden="true"
      className={className ?? "h-full w-full"}
    >
      <rect width="240" height="160" rx="12" fill="#FAF9F5" />
      <rect x="34" y="54" width="112" height="58" rx="6" fill="#14532D" />
      <path d="M146 70 H188 L206 90 V112 H146 V70 Z" fill="#D97706" />
      <rect x="156" y="78" width="24" height="16" rx="2" fill="#FEF3C7" />
      <circle cx="72" cy="116" r="14" fill="#1F2937" />
      <circle cx="72" cy="116" r="6" fill="#E5E7EB" />
      <circle cx="176" cy="116" r="14" fill="#1F2937" />
      <circle cx="176" cy="116" r="6" fill="#E5E7EB" />
    </svg>
  );
}

export function QrTokenSvg({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 240 160"
      fill="none"
      aria-hidden="true"
      className={className ?? "h-full w-full"}
    >
      <rect width="240" height="160" rx="12" fill="#DCFCE7" />
      <rect x="70" y="30" width="100" height="100" rx="10" fill="#FFFFFF" stroke="#14532D" strokeWidth="3" />
      <rect x="84" y="44" width="24" height="24" rx="3" stroke="#14532D" strokeWidth="4" />
      <rect x="92" y="52" width="8" height="8" fill="#14532D" />
      <rect x="132" y="44" width="24" height="24" rx="3" stroke="#14532D" strokeWidth="4" />
      <rect x="140" y="52" width="8" height="8" fill="#14532D" />
      <rect x="84" y="92" width="24" height="24" rx="3" stroke="#14532D" strokeWidth="4" />
      <rect x="92" y="100" width="8" height="8" fill="#14532D" />
      <rect x="132" y="92" width="10" height="10" fill="#D97706" />
      <rect x="146" y="106" width="10" height="10" fill="#14532D" />
    </svg>
  );
}

export function BarChartSvg({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 240 160"
      fill="none"
      aria-hidden="true"
      className={className ?? "h-full w-full"}
    >
      <rect width="240" height="160" rx="12" fill="#FAF9F5" />
      <line x1="32" y1="128" x2="208" y2="128" stroke="#14532D" strokeWidth="3" strokeLinecap="round" />
      <rect x="48" y="84" width="24" height="44" rx="4" fill="#166534" />
      <rect x="88" y="60" width="24" height="68" rx="4" fill="#D97706" />
      <rect x="128" y="42" width="24" height="86" rx="4" fill="#14532D" />
      <rect x="168" y="70" width="24" height="58" rx="4" fill="#73BA9B" />
    </svg>
  );
}

export function InlineFallbackSvg({ variant, className }: SvgFallbackProps) {
  switch (variant) {
    case "wheat":
      return <WheatStalksSvg className={className} />;
    case "truck":
      return <TruckSvg className={className} />;
    case "qr":
      return <QrTokenSvg className={className} />;
    case "chart":
      return <BarChartSvg className={className} />;
  }
}
