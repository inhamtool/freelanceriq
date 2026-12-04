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
    <div className="w-full overflow-x-auto rounded-xl border border-slate-800 bg-slate-950/50 shadow-inner">
      <table className="w-full text-left text-xs md:text-sm text-slate-300 border-collapse">
        {caption && (
          <caption className="p-3 text-xs font-medium text-slate-400 bg-slate-900/80 border-b border-slate-800">
            {caption}
          </caption>
        )}
        <thead>
          <tr className="bg-slate-900/90 text-slate-200 border-b border-slate-800 font-semibold uppercase tracking-wider text-[11px]">
            {columns.map((col, idx) => (
              <th key={idx} className={`py-3.5 px-4 ${col.className || ''}`}>
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-800/60 font-normal">
          {data.map((row, rIdx) => (
            <tr key={rIdx} className="hover:bg-slate-800/40 transition-colors">
              {columns.map((col, cIdx) => (
                <td key={cIdx} className={`py-3 px-4 ${col.className || ''}`}>
                  {col.accessor(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
