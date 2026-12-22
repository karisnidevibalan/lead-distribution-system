export default function DataTable({
  columns,
  rows,
  getRowKey,
  getRowClassName,
  emptyMessage = "No records found.",
}) {
  if (!rows || rows.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-[#D1D5DB] bg-[#F9FAFB] p-6 text-center text-sm text-[#4B5563]">
        {emptyMessage}
      </div>
    );
  }

  return (
    <div>
      {/* Desktop / tablet table */}
      <div className="hidden md:block overflow-x-auto rounded-lg border border-[#D1D5DB] bg-white">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-[#D1D5DB] bg-[#F9FAFB]">
              {columns.map((col) => (
                <th
                  key={col.key}
                  scope="col"
                  className={`px-3 py-2.5 text-xs font-semibold text-[#111827] ${
                    col.headerClassName || ""
                  }`}
                >
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E7EB]">
            {rows.map((row, idx) => {
              const key = getRowKey ? getRowKey(row, idx) : idx;
              const extraClass = getRowClassName ? getRowClassName(row) : "";
              return (
                <tr
                  key={key}
                  className={`transition-colors hover:bg-[#F9FAFB] ${extraClass}`}
                >
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={`px-3 py-2.5 align-top text-xs text-[#111827] ${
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
              className={`rounded-lg border border-[#D1D5DB] bg-white p-3 transition-colors ${extraClass}`}
            >
              <dl className="space-y-1.5 text-xs">
                {columns.map((col) => (
                  <div
                    key={col.key}
                    className="flex flex-wrap items-baseline justify-between gap-2"
                  >
                    <dt className="font-medium text-[#4B5563]">{col.label}</dt>
                    <dd className="text-right font-medium text-[#111827]">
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
