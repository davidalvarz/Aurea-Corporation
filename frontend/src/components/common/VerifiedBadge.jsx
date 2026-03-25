/**
 * Aurea Verified Badge
 * Blue seal/star shape with white checkmark — matches Instagram/X style
 */
export default function VerifiedBadge({ size = 16, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`inline-block flex-shrink-0 ${className}`}
      aria-label="Verified"
    >
      {/* 12-pointed seal shape */}
      <path
        d="M20 2
           L23.5 6.8 L29.5 5.2 L30.2 11.4
           L35.8 14.0 L33.6 19.8 L37.0 24.8
           L32.4 28.2 L32.2 34.4 L26.1 33.8
           L22.4 38.5 L18.0 35.0 L12.0 37.0
           L10.8 30.9 L5.0 28.6 L6.6 22.6
           L2.5 18.2 L7.0 14.6 L6.2 8.4
           L12.3 8.8 L16.0 3.8 Z"
        fill="#0095F6"
      />
      {/* White checkmark */}
      <path
        d="M13 20.5 L18 25.5 L27.5 14.5"
        stroke="white"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </svg>
  );
}
