export default function QuotaSlots({
  used = 0,
  total = 10,
  newlyFilledCount = 0,
  compact = false,
  className = "",
}) {
  const safeTotal = Math.max(1, total);
  const safeUsed = Math.min(safeTotal, Math.max(0, used));

  let filledColor = "bg-[#059669] border-[#059669]";
  let textColor = "text-[#111827]";
  if (safeUsed >= safeTotal) {
    filledColor = "bg-[#B42318] border-[#B42318]";
    textColor = "text-[#B42318]";
  } else if (safeUsed >= safeTotal - 2) {
    filledColor = "bg-[#A15C00] border-[#A15C00]";
    textColor = "text-[#A15C00]";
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
                  : "bg-[#F9FAFB] border-[#D1D5DB]"
              } ${
                isNewlyFilled
                  ? "ring-2 ring-[#059669] ring-offset-1 motion-reduce:ring-0"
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
