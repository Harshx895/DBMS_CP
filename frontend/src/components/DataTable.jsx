import React from 'react';
import { Search } from 'lucide-react';

/**
 * Reusable DataTable component used by every CRUD page.
 * Props:
 *  - columns: [{ key, label, render?, align? }]
 *  - data: array of row objects
 *  - search / onSearch: controlled search state
 *  - searchPlaceholder
 *  - actions: (row) => JSX for row action buttons
 *  - onAdd: callback for "Add" button (null to hide)
 *  - addLabel: string for add button text
 *  - loading: boolean
 *  - emptyMessage: string
 */
const DataTable = ({
  columns = [], data = [], search = '', onSearch,
  searchPlaceholder = 'Search...', actions, onAdd, addLabel = 'Add New',
  loading = false, emptyMessage = 'No records found.'
}) => {

  const filtered = data.filter(row =>
    columns.some(col => {
      const val = col.render ? '' : String(row[col.key] ?? '');
      return val.toLowerCase().includes(search.toLowerCase());
    }) || JSON.stringify(row).toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex items-center justify-between gap-4">
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text" value={search} onChange={e => onSearch(e.target.value)}
            placeholder={searchPlaceholder}
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition"
          />
        </div>
        {onAdd && (
          <button onClick={onAdd}
            className="px-4 py-2 text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg shadow-sm transition flex items-center gap-1.5">
            + {addLabel}
          </button>
        )}
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                {columns.map(col => (
                  <th key={col.key}
                    className={`px-4 py-3 font-semibold text-xs uppercase tracking-wider text-slate-500 ${col.align === 'right' ? 'text-right' : ''}`}>
                    {col.label}
                  </th>
                ))}
                {actions && <th className="px-4 py-3 font-semibold text-xs uppercase tracking-wider text-slate-500 text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <tr key={i}>
                    {columns.map(col => (
                      <td key={col.key} className="px-4 py-3">
                        <div className="h-4 bg-slate-100 rounded animate-pulse w-3/4" />
                      </td>
                    ))}
                    {actions && <td className="px-4 py-3"><div className="h-4 bg-slate-100 rounded animate-pulse w-16 ml-auto" /></td>}
                  </tr>
                ))
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={columns.length + (actions ? 1 : 0)} className="px-4 py-10 text-center text-slate-400 font-medium">
                    {emptyMessage}
                  </td>
                </tr>
              ) : filtered.map((row, idx) => (
                <tr key={idx} className="hover:bg-slate-50/50 transition-colors">
                  {columns.map(col => (
                    <td key={col.key} className={`px-4 py-3 ${col.align === 'right' ? 'text-right' : ''}`}>
                      {col.render ? col.render(row) : <span className="text-slate-700">{row[col.key] ?? '—'}</span>}
                    </td>
                  ))}
                  {actions && <td className="px-4 py-3 text-right">{actions(row)}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="px-4 py-2 bg-slate-50 border-t border-slate-200 text-xs text-slate-500 font-medium">
          {filtered.length} record{filtered.length !== 1 ? 's' : ''} {search && `(filtered from ${data.length})`}
        </div>
      </div>
    </div>
  );
};

export default DataTable;
