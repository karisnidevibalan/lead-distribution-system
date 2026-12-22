export function getControlClassName(hasError) {
  return `w-full rounded-lg border bg-transparent px-3 py-2 text-sm text-[#14213D] placeholder:text-[#6B778C] transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#2747D9] ${
    hasError
      ? "border-[#B42318] focus-visible:outline-[#B42318]"
      : "border-[#C8D1DF] hover:border-[#8D9BB0]"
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
          className="text-sm font-medium text-[#14213D]"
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
        <p className="text-xs text-[#4A5568]">{hint}</p>
      )}
    </div>
  );
}
