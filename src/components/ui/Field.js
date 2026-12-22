export function getControlClassName(hasError) {
  return `w-full rounded-lg border bg-[#F8FAFC] px-3 py-2 text-sm text-[#0F172A] placeholder:text-[#64748B] transition-colors focus:bg-white focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#2563EB] ${
    hasError
      ? "border-[#B42318] focus-visible:outline-[#B42318]"
      : "border-[#94A3B8] hover:border-[#64748B] focus:border-[#2563EB]"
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
          className="text-sm font-medium text-[#0B132B]"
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
        <p className="text-xs text-[#334155]">{hint}</p>
      )}
    </div>
  );
}
