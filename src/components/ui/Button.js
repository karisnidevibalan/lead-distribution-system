"use client";

const VARIANT_CLASSES = {
  primary:
    "bg-[#2563EB] text-white border border-[#2563EB] hover:bg-[#1D4ED8] disabled:bg-[#93C5FD] disabled:border-[#93C5FD]",
  secondary:
    "bg-white text-[#0B132B] border border-[#CBD5E1] hover:bg-[#F8FAFC] disabled:text-[#64748B] disabled:bg-[#F8FAFC]",
  danger:
    "bg-[#B42318] text-white border border-[#B42318] hover:bg-[#931C13] disabled:bg-[#DF9B96] disabled:border-[#DF9B96]",
  ghost:
    "bg-transparent text-[#0B132B] border border-transparent hover:bg-[#F8FAFC] disabled:text-[#64748B]",
};

const SIZE_CLASSES = {
  sm: "px-3 py-1.5 text-xs min-h-[32px]",
  md: "px-4 py-2 text-sm min-h-[40px]",
  lg: "px-5 py-2.5 text-sm min-h-[44px]",
};

export default function Button({
  variant = "primary",
  size = "md",
  loading = false,
  disabled = false,
  type = "button",
  className = "",
  children,
  ...rest
}) {
  const isDisabled = disabled || loading;

  return (
    <button
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      className={`inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] disabled:cursor-not-allowed ${
        VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary
      } ${SIZE_CLASSES[size] || SIZE_CLASSES.md} ${className}`}
      {...rest}
    >
      {loading && (
        <svg
          className="h-4 w-4 animate-spin motion-reduce:animate-none"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <circle
            className="opacity-25"
            cx="12"
            cy="12"
            r="10"
            stroke="currentColor"
            strokeWidth="3"
          />
          <path
            className="opacity-85"
            fill="currentColor"
            d="M4 12a8 8 0 018-8v3a5 5 0 00-5 5H4z"
          />
        </svg>
      )}
      <span>{children}</span>
    </button>
  );
}
