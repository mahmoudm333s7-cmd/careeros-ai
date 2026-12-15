type BrandMarkProps = { size?: number };

export default function BrandMark({ size = 32 }: BrandMarkProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 96 96"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      focusable="false"
    >
      <rect x="5" y="5" width="86" height="86" rx="23" fill="#102228" stroke="#29504D" strokeWidth="2" />
      <path
        d="M57 27A25 25 0 1 0 57 69H69C81 69 81 51 69 51H57C49 51 49 39 57 39H70"
        stroke="#14B8A6"
        strokeWidth="7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M30 58H40V49H50V40H60" stroke="#38BDF8" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M55 40L60 34L66 40" stroke="#F5B942" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
