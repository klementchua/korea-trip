export function Stamp({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 60" className={`animate-stamp pointer-events-none ${className}`} aria-hidden="true">
      <polygon
        points="6,12 20,4 100,4 114,12 116,48 100,56 20,56 4,48"
        fill="#fff7fa"
        fillOpacity="0.55"
        stroke="#b5285f"
        strokeWidth="4"
        strokeLinejoin="miter"
      />
      <text
        x="60"
        y="39"
        textAnchor="middle"
        fontSize="26"
        fontWeight="700"
        fill="#b5285f"
        fontFamily="'Space Grotesk', sans-serif"
      >
        ATE IT!
      </text>
    </svg>
  );
}
