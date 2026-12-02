import Checkbox from '@mui/material/Checkbox'
import { motion } from 'motion/react'
import { itemVariants, listVariants } from '../lib/motion'

// columns: [{ key, header, render(row), align: 'left' | 'right' }]; the first column is the card title on phones.
// actions(row): buttons for the last column / the card footer.
// selection (optional): { selected: Set of row keys, onChange(nextSet), label(row) } adds a checkbox per row
export default function DataTable({ columns, rows, rowKey = (row) => row.id, actions, caption, selection }) {
  const alignClass = (column) => (column.align === 'right' ? 'text-right' : 'text-left')
  const keys = rows.map(rowKey)
  const selectedHere = selection ? keys.filter((key) => selection.selected.has(key)).length : 0
  function toggle(key) {
    const next = new Set(selection.selected)
    if (next.has(key)) next.delete(key)
    else next.add(key)
    selection.onChange(next)
  }
  function toggleAll() {
    const next = new Set(selection.selected)
    keys.forEach((key) => (selectedHere === keys.length ? next.delete(key) : next.add(key)))
    selection.onChange(next)
  }
  const rowCheckbox = (row) => (
    <Checkbox
      size="small"
      checked={selection.selected.has(rowKey(row))}
      onChange={() => toggle(rowKey(row))}
      slotProps={{ input: { 'aria-label': `Chọn ${selection.label(row)}` } }}
    />
  )

  return (
    <>
      {/* tablet and up: a real table */}
      <div className="card hidden overflow-hidden md:block">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            {caption && <caption className="sr-only">{caption}</caption>}
            <thead>
              <tr className="border-b border-line bg-surface-2/60">
                {selection && (
                  <th scope="col" className="w-12 px-2">
                    <Checkbox
                      size="small"
                      checked={keys.length > 0 && selectedHere === keys.length}
                      indeterminate={selectedHere > 0 && selectedHere < keys.length}
                      onChange={toggleAll}
                      slotProps={{ input: { 'aria-label': 'Chọn tất cả trên trang' } }}
                    />
                  </th>
                )}
                {columns.map((column) => (
                  <th key={column.key} scope="col" className={`px-4 py-3 text-[11px] font-semibold tracking-wider whitespace-nowrap text-muted uppercase ${alignClass(column)}`}>
                    {column.header}
                  </th>
                ))}
                {actions && (
                  <th scope="col" className="px-4 py-3">
                    <span className="sr-only">Thao tác</span>
                  </th>
                )}
              </tr>
            </thead>
            <motion.tbody variants={listVariants} initial="hidden" animate="show" className="divide-y divide-line">
              {rows.map((row) => (
                <motion.tr
                  key={rowKey(row)}
                  variants={itemVariants}
                  className={`transition-colors hover:bg-surface-2/50 ${selection?.selected.has(rowKey(row)) ? 'bg-accent/5' : ''}`}
                >
                  {selection && <td className="w-12 px-2">{rowCheckbox(row)}</td>}
                  {columns.map((column) => (
                    <td key={column.key} className={`px-4 py-3 align-middle ${alignClass(column)}`}>
                      {column.render(row)}
                    </td>
                  ))}
                  {actions && <td className="px-4 py-2 text-right whitespace-nowrap">{actions(row)}</td>}
                </motion.tr>
              ))}
            </motion.tbody>
          </table>
        </div>
      </div>

      {/* phones: one card per row */}
      <motion.ul variants={listVariants} initial="hidden" animate="show" className="flex flex-col gap-3 md:hidden">
        {rows.map((row) => (
          <motion.li key={rowKey(row)} variants={itemVariants} className="card p-4">
            <div className="flex items-start gap-1">
              {selection && <div className="-mt-1.5 -ml-2">{rowCheckbox(row)}</div>}
              <div className="min-w-0 flex-1">{columns[0].render(row)}</div>
            </div>
            {columns.length > 1 && (
              <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3">
                {columns.slice(1).map((column) => (
                  <div key={column.key} className="min-w-0">
                    <dt className="text-[11px] font-semibold tracking-wider text-muted uppercase">{column.header}</dt>
                    <dd className="mt-0.5 text-sm">{column.render(row)}</dd>
                  </div>
                ))}
              </dl>
            )}
            {actions && <div className="mt-3 flex flex-wrap justify-end gap-1 border-t border-line pt-3">{actions(row)}</div>}
          </motion.li>
        ))}
      </motion.ul>
    </>
  )
}

export function TableSkeleton({ rows = 5 }) {
  return (
    <div className="card flex flex-col gap-3 p-4" aria-hidden="true">
      <div className="skeleton h-5 w-1/3" />
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="skeleton h-11" />
      ))}
    </div>
  )
}
