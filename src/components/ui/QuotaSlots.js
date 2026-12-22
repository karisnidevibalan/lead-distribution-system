export default function QuotaSlots({
  used = 0,
  total = 10,
  newlyFilledCount = 0,
  compact = false,
  className = "",
}) {
  const safeTotal = Math.max(1, total);
  const safeUsed = Math.min(safeTotal, Math.max(0, used));

  let filledColor = "bg-[#14B8A6] border-[#14B8A6]";
  let textColor = "text-[#F8FAFC]";
  if (safeUsed >= safeTotal) {
    filledColor = "bg-[#F87171] border-[#F87171]";
    textColor = "text-[#FCA5A5]";
  } else if (safeUsed >= safeTotal - 2) {
    filledColor = "bg-[#FBBF24] border-[#FBBF24]";
    textColor = "text-[#FDE68A]";
  }

  return (
    <div
      className={`flex flex-wrap items-center gap-3 ${className}`}
      aria-label={`${safeUsed} of ${safeTotal} used`}
    >
      <div className="flex items-center gap-1" role="presentation">
        {Array.from({ length: safeTotal }, (_, idx) => {
          const isFilled = idx < safeUsed;
          const isNewlyFilled =
            newlyFilledCount > 0 &&
            isFilled &&
            idx >= safeUsed - newlyFilledCount;

          return (
            <span
              key={idx}
              className={`inline-block rounded-xs border transition-colors ${
                compact ? "h-4 w-2" : "h-5 w-2.5 sm:w-3"
              } ${
                isFilled
                  ? filledColor
                  : "bg-[#1E293B] border-[#475569]"
              } ${
                isNewlyFilled
                  ? "ring-2 ring-[#14B8A6] ring-offset-1 ring-offset-[#0F172A] motion-reduce:ring-0"
                  : ""
              }`}
            />
          );
        })}
      </div>

      <span className={`tabular text-xs font-semibold ${textColor}`}>
        {safeUsed} of {safeTotal} used
      </span>
    </div>
  );
}
