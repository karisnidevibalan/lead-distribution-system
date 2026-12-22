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
      className={`flex flex-wrap items-center justify-between gap-3 border-t border-[#1E293B] pt-3 text-xs ${className}`}
    >
      <span className="tabular text-[#CBD5E1]">
        Page <strong className="text-[#F8FAFC]">{page}</strong> of{" "}
        <strong className="text-[#F8FAFC]">{totalPages}</strong>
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
