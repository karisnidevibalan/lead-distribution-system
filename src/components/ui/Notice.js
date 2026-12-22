const NOTICE_STYLES = {
  info: "border-[#14B8A6]/45 bg-[#134E4A]/50 text-[#F8FAFC]",
  success: "border-[#34D399]/40 bg-[#064E3B]/50 text-[#F8FAFC]",
  warning: "border-[#FBBF24]/40 bg-[#78350F]/40 text-[#F8FAFC]",
  error: "border-[#F87171]/45 bg-[#7F1D1D]/45 text-[#F8FAFC]",
};

const ICON_COLORS = {
  info: "text-[#14B8A6]",
  success: "text-[#34D399]",
  warning: "text-[#FBBF24]",
  error: "text-[#F87171]",
};

function NoticeIcon({ tone }) {
  const color = ICON_COLORS[tone] || ICON_COLORS.info;
  if (tone === "success") {
    return (
      <svg className={`h-5 w-5 shrink-0 ${color}`} viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <circle cx="10" cy="10" r="8" stroke="currentColor" strokeWidth="1.6" />
        <path d="M6.5 10.3L8.8 12.6L13.5 7.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (tone === "warning") {
    return (
      <svg className={`h-5 w-5 shrink-0 ${color}`} viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <circle cx="10" cy="10" r="8" stroke="currentColor" strokeWidth="1.6" />
        <path d="M10 6V10.5L13 12" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      </svg>
    );
  }
  if (tone === "error") {
    return (
      <svg className={`h-5 w-5 shrink-0 ${color}`} viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <path d="M10 3L18 17H2L10 3Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M10 8V11.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
        <circle cx="10" cy="14" r="0.9" fill="currentColor" />
      </svg>
    );
  }
  return (
    <svg className={`h-5 w-5 shrink-0 ${color}`} viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <circle cx="10" cy="10" r="8" stroke="currentColor" strokeWidth="1.6" />
      <path d="M10 9V14" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      <circle cx="10" cy="6.2" r="0.9" fill="currentColor" />
    </svg>
  );
}

export default function Notice({
  tone = "info",
  title,
  children,
  className = "",
}) {
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={`flex items-start gap-3 rounded-lg border p-4 text-sm ${
        NOTICE_STYLES[tone] || NOTICE_STYLES.info
      } ${className}`}
    >
      <div className="mt-0.5">
        <NoticeIcon tone={tone} />
      </div>
      <div className="min-w-0 flex-1 space-y-1">
        {title && <p className="font-semibold text-[#F8FAFC]">{title}</p>}
        {children && <div className="text-xs leading-5 text-[#CBD5E1]">{children}</div>}
      </div>
    </div>
  );
}
