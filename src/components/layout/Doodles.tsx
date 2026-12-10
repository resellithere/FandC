import React from "react";

export function FandCMonogram({
  className = "",
  inverted = false,
  large = false,
}: {
  className?: string;
  inverted?: boolean;
  large?: boolean;
}) {
  if (inverted) {
    return (
      <span className={`fandc-logo-wrap${large ? " fandc-logo-lg" : ""} ${className}`.trim()}>
        <img
          src="/brand/fandc-logo-ivory.png"
          alt="F&C"
          width={53}
          height={24}
          className="fandc-logo-img"
        />
      </span>
    );
  }

  return (
    <span className={`fandc-logo-wrap${large ? " fandc-logo-lg" : ""} ${className}`.trim()}>
      <img
        src="/brand/fandc-logo-ink.png"
        alt="F&C"
        width={53}
        height={24}
        className="fandc-logo-img fandc-logo-for-light"
      />
      <img
        src="/brand/fandc-logo-ivory.png"
        alt="F&C"
        width={53}
        height={24}
        className="fandc-logo-img fandc-logo-for-dark"
      />
    </span>
  );
}

export function TerminusMark({ className = "brand-mark" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 180 180" fill="none" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="11" strokeLinecap="square" strokeLinejoin="miter">
        <path d="M46 74 V46 H74" />
        <path d="M126 46 H154 V74" />
        <path d="M46 126 V154 H74" />
        <path d="M126 154 H154 V126" />
      </g>
      <path d="M68 72 H132 V86 H107 V130 H93 V86 H68 Z" fill="currentColor" />
      <rect x="135" y="128" width="13" height="13" fill="var(--accent-copper)" />
    </svg>
  );
}

export function HeroWireframeBackdrop() {
  return (
    <svg className="hero-doodle-bg" viewBox="0 0 1440 720" fill="none" aria-hidden="true">
      <path d="M980 -80 C 880 180, 920 420, 1280 680" stroke="var(--doodle-stroke)" strokeWidth="1" />
      <circle cx="1160" cy="240" r="320" stroke="var(--doodle-stroke)" strokeWidth="1" strokeDasharray="4 6" />
      <circle cx="1160" cy="240" r="190" stroke="var(--doodle-stroke)" strokeWidth="1" />
      <path d="M-80 580 Q 480 460 1520 620" stroke="var(--doodle-accent)" strokeWidth="1" />
      <line x1="960" y1="240" x2="1360" y2="240" stroke="var(--doodle-stroke)" strokeWidth="1" strokeDasharray="2 5" />
      <line x1="1160" y1="40" x2="1160" y2="440" stroke="var(--doodle-stroke)" strokeWidth="1" strokeDasharray="2 5" />
    </svg>
  );
}

export function DarkBandArcs() {
  return (
    <svg className="dark-band-arcs" viewBox="0 0 1440 380" fill="none" aria-hidden="true">
      <path d="M-120 360 C 260 120, 740 80, 1520 320" stroke="rgba(197,126,86,0.28)" strokeWidth="1" />
      <path d="M220 -60 C 520 260, 1020 300, 1540 80" stroke="rgba(244,239,232,0.12)" strokeWidth="1" />
    </svg>
  );
}

export function IsometricCubeDoodle() {
  return (
    <svg className="doodle-svg" viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="1">
      <polygon points="32,8 54,20 54,44 32,56 10,44 10,20" />
      <polyline points="10,20 32,32 54,20" />
      <line x1="32" y1="32" x2="32" y2="56" />
      <polyline points="18,28 32,36 46,28" strokeDasharray="2 3" />
      <polyline points="21,40 32,46 43,40" strokeDasharray="2 3" />
    </svg>
  );
}

export function OrbitalRingsDoodle() {
  return (
    <svg className="doodle-svg" viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="1">
      <circle cx="32" cy="24" r="14" />
      <circle cx="24" cy="37" r="14" />
      <circle cx="40" cy="37" r="14" />
      <circle cx="32" cy="32" r="2.4" fill="var(--accent-copper)" stroke="none" />
    </svg>
  );
}

export function PolicyPlanesDoodle() {
  return (
    <svg className="doodle-svg" viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="1">
      <polygon points="32,10 54,20 32,30 10,20" />
      <polygon points="32,22 54,32 32,42 10,32" />
      <polygon points="32,34 54,44 32,54 10,44" stroke="var(--accent-copper)" />
    </svg>
  );
}

export function LedgerNodesDoodle() {
  return (
    <svg className="doodle-svg" viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="1">
      <rect x="10" y="12" width="14" height="14" rx="2" />
      <rect x="40" y="12" width="14" height="14" rx="2" />
      <rect x="25" y="38" width="14" height="14" rx="2" stroke="var(--accent-copper)" />
      <line x1="24" y1="19" x2="40" y2="19" strokeDasharray="2 2" />
      <line x1="17" y1="26" x2="29" y2="38" />
      <line x1="47" y1="26" x2="35" y2="38" />
    </svg>
  );
}
