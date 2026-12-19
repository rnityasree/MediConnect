export default function MicButton({ listening, onClick, label, disabled, size = "lg" }) {
  return (
    <button
      type="button"
      className={`mic mic-${size} ${listening ? "mic-on" : ""}`}
      onClick={onClick}
      disabled={disabled}
      aria-pressed={listening}
      aria-label={label}
      title={label}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        {listening ? (
          <rect x="7" y="7" width="10" height="10" rx="2" />
        ) : (
          <path d="M12 14a3 3 0 0 0 3-3V5a3 3 0 1 0-6 0v6a3 3 0 0 0 3 3zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V21h2v-3.08A7 7 0 0 0 19 11h-2z" />
        )}
      </svg>
    </button>
  );
}
