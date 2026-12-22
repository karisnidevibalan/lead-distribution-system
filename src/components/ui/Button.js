"use client";

const VARIANT_CLASSES = {
  primary:
    "bg-[#14B8A6] text-[#0F172A] border border-[#14B8A6] hover:bg-[#2DD4BF] disabled:bg-[#134E4A] disabled:text-[#94A3B8] disabled:border-[#134E4A]",
  secondary:
    "bg-[#1E293B] text-[#F8FAFC] border border-[#475569] hover:bg-[#334155] disabled:text-[#64748B] disabled:bg-[#0F172A]",
  danger:
    "bg-[#DC2626] text-white border border-[#DC2626] hover:bg-[#B91C1C] disabled:bg-[#7F1D1D] disabled:border-[#7F1D1D]",
  ghost:
    "bg-transparent text-[#CBD5E1] border border-transparent hover:bg-[#1E293B] hover:text-[#F8FAFC] disabled:text-[#64748B]",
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
      className={`inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14B8A6] disabled:cursor-not-allowed ${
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
