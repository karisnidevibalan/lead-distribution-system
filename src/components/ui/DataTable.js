export default function DataTable({
  columns,
  rows,
  getRowKey,
  getRowClassName,
  emptyMessage = "No records found.",
}) {
  if (!rows || rows.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-[#C8D1DF] bg-transparent p-6 text-center text-sm text-[#4A5568]">
        {emptyMessage}
      </div>
    );
  }

  return (
    <div>
      {/* Desktop / tablet table */}
      <div className="hidden md:block overflow-x-auto rounded-lg border border-[#C8D1DF] bg-transparent">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-[#C8D1DF] bg-[#14213D]/[0.04]">
              {columns.map((col) => (
                <th
                  key={col.key}
                  scope="col"
                  className={`px-3 py-2.5 text-xs font-semibold text-[#14213D] ${
                    col.headerClassName || ""
                  }`}
                >
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E6EBF2]">
            {rows.map((row, idx) => {
              const key = getRowKey ? getRowKey(row, idx) : idx;
              const extraClass = getRowClassName ? getRowClassName(row) : "";
              return (
                <tr
                  key={key}
                  className={`transition-colors hover:bg-[#14213D]/[0.03] ${extraClass}`}
                >
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={`px-3 py-2.5 align-top text-xs text-[#14213D] ${
                        col.cellClassName || ""
                      }`}
                    >
                      {col.render ? col.render(row) : row[col.key]}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Phone stacked entries (360px+) */}
      <ul className="space-y-2 md:hidden">
        {rows.map((row, idx) => {
          const key = getRowKey ? getRowKey(row, idx) : idx;
          const extraClass = getRowClassName ? getRowClassName(row) : "";
          return (
            <li
              key={key}
              className={`rounded-lg border border-[#C8D1DF] bg-transparent p-3 transition-colors ${extraClass}`}
            >
              <dl className="space-y-1.5 text-xs">
                {columns.map((col) => (
                  <div
                    key={col.key}
                    className="flex flex-wrap items-baseline justify-between gap-2"
                  >
                    <dt className="font-medium text-[#4A5568]">{col.label}</dt>
                    <dd className="text-right font-medium text-[#14213D]">
                      {col.render ? col.render(row) : row[col.key]}
                    </dd>
                  </div>
                ))}
              </dl>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
