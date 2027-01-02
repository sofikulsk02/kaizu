import React from "react";

interface IconProps {
  className?: string;
}

/** Cozy layered pine tree mark matching the reference header */
export const PineBrandSvg: React.FC<IconProps> = ({ className = "h-5 w-5" }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M12 2.5L6.5 9.5H10L5.5 15.5H9.5L5 20.5H19L14.5 15.5H18.5L14 9.5H17.5L12 2.5Z"
      fill="currentColor"
      fillOpacity="0.16"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
    <path d="M12 20.5V22.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
  </svg>
);

/** Minimal leaf SVG */
export const CozyLeafSvg: React.FC<IconProps> = ({ className = "h-4 w-4" }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M19.5 4.5C12.5 4.5 6.5 8.5 5.5 16.5C13.5 15.5 19.5 11 19.5 4.5Z"
      fill="#7AA899"
      fillOpacity="0.28"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
    <path
      d="M5.5 16.5L13 10.5M5.5 16.5L4 19.5"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
  </svg>
);

/** Minimal journal/notebook SVG */
export const CozyNotebookSvg: React.FC<IconProps> = ({ className = "h-4 w-4" }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <rect
      x="6"
      y="3.5"
      width="13"
      height="17"
      rx="2"
      fill="currentColor"
      fillOpacity="0.08"
      stroke="currentColor"
      strokeWidth="1.6"
    />
    <path
      d="M4.5 7.5H7.5M4.5 12H7.5M4.5 16.5H7.5M10.5 8.5H15.5M10.5 12.5H14.5"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
  </svg>
);

/** Minimal calm sparkles/sun SVG */
export const CozyCalmSvg: React.FC<IconProps> = ({ className = "h-4 w-4" }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <circle
      cx="12"
      cy="12"
      r="4.2"
      fill="#E46458"
      fillOpacity="0.22"
      stroke="currentColor"
      strokeWidth="1.6"
    />
    <path
      d="M12 3.5V5.5M12 18.5V20.5M3.5 12H5.5M18.5 12H20.5M6.2 6.2L7.6 7.6M16.4 16.4L17.8 17.8M17.8 6.2L16.4 7.6M7.6 16.4L6.2 17.8"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
  </svg>
);

export const NavDashboardSvg: React.FC<IconProps> = ({ className = "h-4 w-4" }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <rect x="3.5" y="3.5" width="7.5" height="7.5" rx="2" stroke="currentColor" strokeWidth="1.6" />
    <rect x="13" y="3.5" width="7.5" height="5" rx="1.75" stroke="currentColor" strokeWidth="1.6" />
    <rect x="13" y="10.5" width="7.5" height="10" rx="2" stroke="currentColor" strokeWidth="1.6" />
    <rect x="3.5" y="13" width="7.5" height="7.5" rx="2" stroke="currentColor" strokeWidth="1.6" />
  </svg>
);

export const NavDailyTasksSvg: React.FC<IconProps> = ({ className = "h-4 w-4" }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <rect x="4" y="4" width="16" height="16" rx="3" stroke="currentColor" strokeWidth="1.6" />
    <path
      d="M8.5 10L10.5 12L15.5 7.5M8.5 15.5H15.5"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const NavSubjectsSvg: React.FC<IconProps> = ({ className = "h-4 w-4" }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M4.5 5.5C4.5 4.67 5.17 4 6 4H11C11.55 4 12 4.45 12 5V19.5C11 18.7 9.8 18.2 8.5 18.2H5.5C4.95 18.2 4.5 17.75 4.5 17.2V5.5Z"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
    <path
      d="M19.5 5.5C19.5 4.67 18.83 4 18 4H13C12.45 4 12 4.45 12 5V19.5C13 18.7 14.2 18.2 15.5 18.2H18.5C19.05 18.2 19.5 17.75 19.5 17.2V5.5Z"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
  </svg>
);

export const NavGoalsSvg: React.FC<IconProps> = ({ className = "h-4 w-4" }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="1.6" />
    <circle cx="12" cy="12" r="4.5" stroke="currentColor" strokeWidth="1.6" />
    <circle cx="12" cy="12" r="1.4" fill="currentColor" />
  </svg>
);

export const NavProjectsSvg: React.FC<IconProps> = ({ className = "h-4 w-4" }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M3.5 7.5C3.5 6.4 4.4 5.5 5.5 5.5H9.5L11.5 7.5H18.5C19.6 7.5 20.5 8.4 20.5 9.5V17C20.5 18.1 19.6 19 18.5 19H5.5C4.4 19 3.5 18.1 3.5 17V7.5Z"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
    <path d="M8 13H16" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
  </svg>
);

export const NavThoughtsSvg: React.FC<IconProps> = ({ className = "h-4 w-4" }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M19.5 4.5C12.5 4.5 6.5 8.5 5.5 16.5C13.5 15.5 19.5 11 19.5 4.5Z"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
    <path
      d="M5.5 16.5L12.5 11M5.5 16.5L4 19.5"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
  </svg>
);

export const NavSecuritySvg: React.FC<IconProps> = ({ className = "h-4 w-4" }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M12 3.5L5.5 6.2V11.6C5.5 15.9 8.28 19.65 12 20.8C15.72 19.65 18.5 15.9 18.5 11.6V6.2L12 3.5Z"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
    <circle cx="12" cy="11.2" r="1.6" stroke="currentColor" strokeWidth="1.5" />
    <path d="M12 12.8V15" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

export const NavBudgetSvg: React.FC<IconProps> = ({ className = "h-4 w-4" }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <rect
      x="3.5"
      y="6"
      width="17"
      height="13"
      rx="3"
      stroke="currentColor"
      strokeWidth="1.6"
    />
    <path
      d="M15 12.5H20.5V15H15C14.3 15 13.75 14.45 13.75 13.75C13.75 13.05 14.3 12.5 15 12.5Z"
      fill="currentColor"
      fillOpacity="0.18"
      stroke="currentColor"
      strokeWidth="1.5"
    />
    <path d="M6.5 6V5.2C6.5 4.25 7.25 3.5 8.2 3.5H16.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

export const NavBucketListSvg: React.FC<IconProps> = ({ className = "h-4 w-4" }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M6.5 4.5H17.5C18.33 4.5 19 5.17 19 6V19.5L12 15.8L5 19.5V6C5 5.17 5.67 4.5 6.5 4.5Z"
      fill="currentColor"
      fillOpacity="0.14"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
    <path
      d="M9.5 9.8L11.2 11.4L14.8 8"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const NavActivitySvg: React.FC<IconProps> = ({ className = "h-4 w-4" }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M3.5 13H7L9.5 7L13.5 17L16.5 11L18.5 13H20.5"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const NavSettingsSvg: React.FC<IconProps> = ({ className = "h-4 w-4" }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M4 7.5H14M18 7.5H20M4 16.5H7M11 16.5H20"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
    <circle cx="16" cy="7.5" r="2" stroke="currentColor" strokeWidth="1.6" />
    <circle cx="9" cy="16.5" r="2" stroke="currentColor" strokeWidth="1.6" />
  </svg>
);

/** Calm two-tone SVG for Learning Areas / Subjects card header */
export const CardBooksSvg: React.FC<IconProps> = ({ className = "h-5 w-5" }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M4.5 6.5C4.5 5.4 5.4 4.5 6.5 4.5H11C11.55 4.5 12 4.95 12 5.5V19C10.9 18.3 9.6 18 8.2 18H5.5C4.95 18 4.5 17.55 4.5 17V6.5Z"
      fill="#7AA899"
      fillOpacity="0.22"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
    <path
      d="M19.5 6.5C19.5 5.4 18.6 4.5 17.5 4.5H13C12.45 4.5 12 4.95 12 5.5V19C13.1 18.3 14.4 18 15.8 18H18.5C19.05 18 19.5 17.55 19.5 17V6.5Z"
      fill="#7AA899"
      fillOpacity="0.12"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
  </svg>
);

/** Calm two-tone SVG for Goals card header */
export const CardPeakGoalSvg: React.FC<IconProps> = ({ className = "h-5 w-5" }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M3.5 19L9.5 8.5L13.5 14.5L16.5 10.5L20.5 19H3.5Z"
      fill="#7AA899"
      fillOpacity="0.24"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
    <circle cx="17.5" cy="6.5" r="2" fill="#E46458" fillOpacity="0.75" />
  </svg>
);

/** Subtle calm pine-hill corner watermark for inside cards */
export const CardCornerPinesSvg: React.FC<IconProps> = ({ className = "h-20 w-36" }) => (
  <svg viewBox="0 0 180 96" fill="none" className={className} aria-hidden="true">
    <path
      d="M18 96 Q58 58 98 80 Q138 48 180 74 L180 96 Z"
      fill="var(--pale-sage)"
      fillOpacity="0.55"
    />
    {/* Soft pine silhouettes */}
    <path
      d="M126 30 L114 52 H122 L110 70 H142 L130 52 H138 Z"
      fill="var(--sage)"
      fillOpacity="0.38"
    />
    <path
      d="M152 20 L138 46 H147 L133 68 H171 L157 46 H166 Z"
      fill="var(--forest-green)"
      fillOpacity="0.22"
    />
    {/* Warm tiny sun dot */}
    <circle cx="96" cy="30" r="6" fill="#E46458" fillOpacity="0.28" />
    {/* Gentle water ripple */}
    <path
      d="M44 88 H84 M102 88 H128"
      stroke="var(--sage)"
      strokeOpacity="0.45"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
  </svg>
);

/** Calm wide pine-trees & lakeside horizon SVG for the top Dashboard hero */
export const DashboardHeroScenicSvg: React.FC<IconProps> = ({
  className = "h-36 w-full",
}) => (
  <svg
    viewBox="0 0 640 160"
    preserveAspectRatio="xMaxYMax slice"
    fill="none"
    className={className}
    aria-hidden="true"
  >
    {/* Soft sky glow & clouds */}
    <circle cx="490" cy="44" r="18" fill="#E46458" fillOpacity="0.22" />
    <circle cx="490" cy="44" r="11" fill="#E46458" fillOpacity="0.32" />
    <g fill="var(--surface-primary)" fillOpacity="0.75">
      <ellipse cx="290" cy="108" rx="68" ry="26" />
      <ellipse cx="355" cy="96" rx="58" ry="30" />
      <ellipse cx="430" cy="112" rx="74" ry="24" />
      <ellipse cx="555" cy="102" rx="66" ry="28" />
    </g>

    {/* Layered pine trees on right horizon */}
    <g stroke="#29463E" strokeWidth="1.8" strokeLinejoin="round">
      {/* Small left pine */}
      <rect x="336" y="114" width="5" height="22" fill="#8D6E63" />
      <path d="M338.5 72 L322 96 H332 L318 118 H359 L345 96 H355 Z" fill="#B7D2C6" />

      {/* Medium pine */}
      <rect x="386" y="106" width="6" height="30" fill="#8D6E63" />
      <path d="M389 48 L368 80 H380 L363 108 H415 L398 80 H410 Z" fill="#9BBCAE" />

      {/* Tall main pine */}
      <rect x="524" y="102" width="7" height="34" fill="#8D6E63" />
      <path d="M527.5 32 L500 72 H516 L494 106 H561 L539 72 H555 Z" fill="#A9C7BA" />

      {/* Right companion pine */}
      <rect x="582" y="108" width="6" height="28" fill="#8D6E63" />
      <path d="M585 56 L565 86 H576 L560 112 H610 L594 86 H605 Z" fill="#B7D2C6" />
    </g>

    {/* Gentle grassy banks & pier */}
    <g stroke="#29463E" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      {/* Left pier edge */}
      <rect x="260" y="132" width="175" height="8" rx="2" fill="#B0937D" />
      {/* Tiny sitting character fishing in coral sweater */}
      <line x1="422" y1="126" x2="454" y2="112" />
      <line x1="454" y1="112" x2="454" y2="148" strokeOpacity="0.6" strokeWidth="1.2" />
      <rect x="412" y="121" width="10" height="11" rx="3" fill="#E46458" />
      <circle cx="417" cy="115" r="4.5" fill="#FAFDFC" />
      <ellipse cx="415" cy="109" rx="1.5" ry="3.5" fill="#FAFDFC" />
      <ellipse cx="419" cy="109" rx="1.5" ry="3.5" fill="#FAFDFC" />

      {/* Right bank & flower */}
      <rect x="500" y="132" width="145" height="8" rx="2" fill="#B0937D" />
      <line x1="514" y1="132" x2="514" y2="122" />
      <circle cx="514" cy="120" r="3" fill="#E46458" />
    </g>

    {/* Calm lake water strip */}
    <rect x="0" y="140" width="640" height="22" fill="#B3D0C8" fillOpacity="0.72" />
    <line x1="120" y1="140" x2="640" y2="140" stroke="#29463E" strokeWidth="1.6" strokeOpacity="0.75" />

    {/* Water ripples */}
    <g stroke="#F6FAF8" strokeOpacity="0.7" strokeWidth="1.5" strokeLinecap="round">
      <line x1="442" y1="148" x2="472" y2="148" />
      <line x1="450" y1="154" x2="466" y2="154" />
      <line x1="540" y1="150" x2="585" y2="150" />
    </g>
  </svg>
);
