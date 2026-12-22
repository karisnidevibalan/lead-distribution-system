export function getControlClassName(hasError) {
  return `w-full rounded-lg border bg-[#F9FAFB] px-3 py-2 text-sm text-[#111827] placeholder:text-[#6B7280] transition-colors focus:bg-white focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#059669] ${
    hasError
      ? "border-[#B42318] focus-visible:outline-[#B42318]"
      : "border-[#9CA3AF] hover:border-[#6B7280] focus:border-[#059669]"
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
          className="text-sm font-medium text-[#111827]"
        >
          {label}
          {required && (
            <span className="ml-1 text-[#B42318]" aria-hidden="true">
              *
            </span>
          )}
        </label>
        {error && (
          <p
            id={id ? `${id}-error` : undefined}
            role="alert"
            className="text-xs font-medium text-[#B42318]"
          >
            {error}
          </p>
        )}
      </div>

      {children}

      {hint && !error && (
        <p className="text-xs text-[#4B5563]">{hint}</p>
      )}
    </div>
  );
}
