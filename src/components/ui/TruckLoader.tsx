import styles from "./TruckLoader.module.css";

export type TruckVariant = "inline" | "card" | "section" | "page" | "overlay";

type Props = {
  variant?: TruckVariant;
  size?: number | string;
  message?: string;
  label?: string;
};

export function TruckLoader({
  variant = "section",
  size,
  message,
  label,
}: Props) {
  return (
    <span
      role="status"
      aria-live="polite"
      aria-atomic="true"
      className={styles.loader + " " + styles[variant]}
    >
      <svg
        viewBox="0 0 180 88"
        width="180"
        height="88"
        style={{ width: size }}
        aria-hidden="true"
        focusable="false"
        fill="var(--brand-blue)"
      >
        <path
          d="M5 36h18M13 47h10"
          stroke="currentColor"
          opacity=".45"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path d="M27 60h134v9H27z" fill="#173448" />
        <g className={styles.body}>
          <rect x="30" y="9" width="87" height="51" rx="5" />
          <path d="M121 60V24h19q5 0 8 5l12 17q5 2 5 8v6Z" />
          <path d="M128 30h13l11 16h-24Z" fill="#173448" />
          <path d="M131 32h7l-7 10Z" fill="white" opacity=".4" />
          <path d="M30 55h87v5H30zm126-4h9v6h-9z" fill="var(--brand-orange)" />
          <text
            x="73"
            y="41"
            textAnchor="middle"
            fontFamily="Arial,sans-serif"
            fontWeight="900"
            fontSize="19"
            letterSpacing="-.8"
            fill="#08273b"
          >
            RestGro
          </text>
        </g>
        {[53, 141].map((x) => (
          <g key={x} transform={`translate(${x} 67)`}>
            <circle r="11" fill="#122737" stroke="#a3bcc8" />
            <g className={styles.wheel}>
              <circle r="6" fill="#edf6fa" />
              <path d="M0-6V6M-6 0H6" stroke="#47677a" strokeWidth="2" />
              <circle r="2.5" fill="var(--brand-orange)" />
            </g>
          </g>
        ))}
        <path
          className={styles.road}
          d="M0 83h216"
          stroke="currentColor"
          opacity=".5"
          strokeWidth="2"
          strokeDasharray="23 13"
        />
      </svg>
      {message && <span aria-hidden={label ? true : undefined}>{message}</span>}
      {(label || !message) && (
        <span className={styles.hidden}>{label || "Loading"}</span>
      )}
    </span>
  );
}
