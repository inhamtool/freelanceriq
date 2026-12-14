import React from 'react';

export interface ColumnDef<T> {
  header: string;
  accessor: (row: T) => React.ReactNode;
  className?: string;
}

interface LimitsTableProps<T> {
  columns: ColumnDef<T>[];
  data: T[];
  caption?: string;
}

export function LimitsTable<T>({ columns, data, caption }: LimitsTableProps<T>) {
  return (
    <div className="w-full max-w-full space-y-1.5">
      <p className="sm:hidden text-[11px] text-txt-tertiary">
        Scroll horizontally inside the table if columns extend off-screen.
      </p>
      {/* Desktop & bounded horizontal scroll table */}
      <div className="w-full overflow-x-auto rounded-xl border border-app-border bg-surface-1">
        <table className="w-full min-w-[540px] text-left text-sm text-txt-secondary border-collapse">
          {caption && (
            <caption className="px-4 py-2.5 text-left text-xs font-semibold text-txt-tertiary bg-surface-2 border-b border-app-border">
              {caption}
            </caption>
          )}
          <thead>
            <tr className="bg-surface-2 text-txt-primary border-b border-app-border text-xs font-semibold uppercase tracking-wider">
              {columns.map((col, idx) => (
                <th key={idx} scope="col" className={`py-3 px-4 ${col.className || ''}`}>
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-subtle-border">
            {data.map((row, rIdx) => (
              <tr key={rIdx} className="hover:bg-surface-2/60 transition-colors">
                {columns.map((col, cIdx) => (
                  <td key={cIdx} className={`py-3.5 px-4 align-top leading-5 ${col.className || ''}`}>
                    {col.accessor(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
