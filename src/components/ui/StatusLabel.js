const TONE_MAP = {
  success: {
    box: "border-[#16794C]/35 bg-[#16794C]/[0.08] text-[#16794C]",
    icon: "check",
  },
  warning: {
    box: "border-[#A15C00]/35 bg-[#A15C00]/[0.08] text-[#A15C00]",
    icon: "clock",
  },
  error: {
    box: "border-[#B42318]/35 bg-[#B42318]/[0.08] text-[#B42318]",
    icon: "alert",
  },
  info: {
    box: "border-[#2747D9]/35 bg-[#2747D9]/[0.08] text-[#2747D9]",
    icon: "dot",
  },
  neutral: {
    box: "border-[#C8D1DF] bg-transparent text-[#4A5568]",
    icon: "minus",
  },
};

function StatusIcon({ kind }) {
  if (kind === "check") {
    return (
      <svg className="h-3.5 w-3.5 shrink-0" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <path
          d="M3.5 8.5L6.5 11.5L12.5 4.5"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (kind === "clock") {
    return (
      <svg className="h-3.5 w-3.5 shrink-0" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <circle cx="8" cy="8" r="5.5" stroke="currentColor" strokeWidth="1.5" />
        <path
          d="M8 5V8.5L10.5 9.5"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
    );
  }
  if (kind === "alert") {
    return (
      <svg className="h-3.5 w-3.5 shrink-0" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <path
          d="M8 2.5L14 13H2L8 2.5Z"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path d="M8 6.5V9.2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        <circle cx="8" cy="11.2" r="0.7" fill="currentColor" />
      </svg>
    );
  }
  if (kind === "minus") {
    return (
      <svg className="h-3.5 w-3.5 shrink-0" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <circle cx="8" cy="8" r="5.5" stroke="currentColor" strokeWidth="1.5" />
        <path d="M5.5 8H10.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg className="h-3.5 w-3.5 shrink-0" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="8" cy="8" r="3" fill="currentColor" />
    </svg>
  );
}

export default function StatusLabel({ tone = "neutral", label, className = "" }) {
  const style = TONE_MAP[tone] || TONE_MAP.neutral;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-semibold ${style.box} ${className}`}
    >
      <StatusIcon kind={style.icon} />
      <span>{label}</span>
    </span>
  );
}
