export default function DataTable({
  columns,
  rows,
  getRowKey,
  getRowClassName,
  emptyMessage = "No records found.",
}) {
  if (!rows || rows.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-6 text-center text-sm text-[#334155]">
        {emptyMessage}
      </div>
    );
  }

  return (
    <div>
      {/* Desktop / tablet table */}
      <div className="hidden md:block overflow-x-auto rounded-lg border border-[#CBD5E1] bg-white">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-[#CBD5E1] bg-[#F8FAFC]">
              {columns.map((col) => (
                <th
                  key={col.key}
                  scope="col"
                  className={`px-3 py-2.5 text-xs font-semibold text-[#0B132B] ${
                    col.headerClassName || ""
                  }`}
                >
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E8F0]">
            {rows.map((row, idx) => {
              const key = getRowKey ? getRowKey(row, idx) : idx;
              const extraClass = getRowClassName ? getRowClassName(row) : "";
              return (
                <tr
                  key={key}
                  className={`transition-colors hover:bg-[#F8FAFC] ${extraClass}`}
                >
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={`px-3 py-2.5 align-top text-xs text-[#0B132B] ${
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
              className={`rounded-lg border border-[#CBD5E1] bg-white p-3 transition-colors ${extraClass}`}
            >
              <dl className="space-y-1.5 text-xs">
                {columns.map((col) => (
                  <div
                    key={col.key}
                    className="flex flex-wrap items-baseline justify-between gap-2"
                  >
                    <dt className="font-medium text-[#334155]">{col.label}</dt>
                    <dd className="text-right font-medium text-[#0B132B]">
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
