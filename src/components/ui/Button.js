"use client";

const VARIANT_CLASSES = {
  primary:
    "bg-[#059669] text-white border border-[#059669] hover:bg-[#047857] disabled:bg-[#6EE7B7] disabled:border-[#6EE7B7]",
  secondary:
    "bg-white text-[#111827] border border-[#D1D5DB] hover:bg-[#F9FAFB] disabled:text-[#9CA3AF] disabled:bg-[#F9FAFB]",
  danger:
    "bg-[#B42318] text-white border border-[#B42318] hover:bg-[#931C13] disabled:bg-[#DF9B96] disabled:border-[#DF9B96]",
  ghost:
    "bg-transparent text-[#4B5563] border border-transparent hover:bg-[#F9FAFB] hover:text-[#111827] disabled:text-[#9CA3AF]",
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
      className={`inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#059669] disabled:cursor-not-allowed ${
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
