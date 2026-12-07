export default function ArrowIcon({ diagonal = false, className = "" }) {
  return (
    <svg
      className={`ui-arrow${className ? ` ${className}` : ""}`}
      viewBox="0 0 20 20"
      aria-hidden="true"
      focusable="false"
    >
      {diagonal ? (
        <path d="M6 14 14 6M7 6h7v7" />
      ) : (
        <path d="M3.5 10h12m-4.5-4.5L15.5 10 11 14.5" />
      )}
    </svg>
  );
}
