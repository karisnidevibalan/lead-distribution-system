import Button from "./Button";

export default function Pagination({
  page,
  totalPages,
  totalItems,
  onPageChange,
  className = "",
}) {
  if (totalPages <= 1) return null;

  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-3 border-t border-[#E6EBF2] pt-3 text-xs ${className}`}
    >
      <span className="tabular text-[#4A5568]">
        Page <strong className="text-[#14213D]">{page}</strong> of{" "}
        <strong className="text-[#14213D]">{totalPages}</strong>
        {typeof totalItems === "number" ? ` · ${totalItems} total` : ""}
      </span>

      <div className="flex items-center gap-2">
        <Button
          variant="secondary"
          size="sm"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          Previous
        </Button>
        <Button
          variant="secondary"
          size="sm"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          Next
        </Button>
      </div>
    </div>
  );
}
