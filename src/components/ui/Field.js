export function getControlClassName(hasError) {
  return `w-full rounded-lg border bg-[#1E293B] px-3 py-2 text-sm text-[#FFFFFF] placeholder:text-[#94A3B8] transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#14B8A6] ${
    hasError
      ? "border-[#F87171] focus-visible:outline-[#F87171]"
      : "border-[#475569] hover:border-[#64748B] focus:border-[#14B8A6]"
  }`;
}

export default function Field({
  id,
  label,
  required = false,
  hint = "",
  error = "",
  children,
  className = "",
}) {
  return (
    <div className={`space-y-1.5 ${className}`}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <label
          htmlFor={id}
          className="text-sm font-medium text-[#F8FAFC]"
        >
          {label}
          {required && (
            <span className="ml-1 text-[#F87171]" aria-hidden="true">
              *
            </span>
          )}
        </label>
        {error && (
          <p
            id={id ? `${id}-error` : undefined}
            role="alert"
            className="text-xs font-medium text-[#FCA5A5]"
          >
            {error}
          </p>
        )}
      </div>

      {children}

      {hint && !error && (
        <p className="text-xs text-[#CBD5E1]">{hint}</p>
      )}
    </div>
  );
}
