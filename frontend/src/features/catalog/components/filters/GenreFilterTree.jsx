import Checkbox from '@mui/material/Checkbox'
import { ChevronRight } from 'lucide-react'
import { useState } from 'react'

const ROOTS_SHOWN = 6

// every id below `node` (not the node itself)
function descendantIds(node) {
  return node.children.flatMap((child) => [child.id, ...descendantIds(child)])
}

// ids on the way from a root to each selected genre, so those branches start expanded
function ancestorsOfSelected(nodes, selected, path = []) {
  return nodes.flatMap((node) => [
    ...(selected.includes(node.id) ? path : []),
    ...ancestorsOfSelected(node.children, selected, [...path, node.id]),
  ])
}

function Node({ node, depth, selected, impliedBy, expanded, onExpand, onToggle }) {
  const open = expanded.has(node.id)
  // a ticked ancestor already includes this genre (the backend searches whole subtrees)
  const implied = impliedBy !== null
  const checked = implied || selected.includes(node.id)
  const hasChildren = node.children.length > 0

  return (
    <li>
      <div className="flex items-center gap-0.5 rounded-control pr-2 hover:bg-surface-2" style={{ paddingLeft: depth * 14 }}>
        {hasChildren ? (
          <button
            type="button"
            onClick={() => onExpand(node.id)}
            className="flex size-7 shrink-0 items-center justify-center rounded-md text-muted hover:text-fg"
            aria-expanded={open}
            aria-label={`${open ? 'Thu gọn' : 'Mở'} ${node.name}`}
          >
            <ChevronRight size={15} className={`transition-transform ${open ? 'rotate-90' : ''}`} aria-hidden="true" />
          </button>
        ) : (
          <span className="size-7 shrink-0" />
        )}
        <label className={`flex min-w-0 flex-1 cursor-pointer items-center gap-1 py-0.5 text-sm ${implied ? 'text-muted' : ''}`}>
          <Checkbox size="small" checked={checked} disabled={implied} onChange={() => onToggle(node)} className="!p-1" />
          <span className="min-w-0 flex-1 truncate">{node.name}</span>
          <span className="tabular shrink-0 text-xs text-muted">{node.bookCount}</span>
        </label>
      </div>
      {hasChildren && open && (
        <ul>
          {node.children.map((child) => (
            <Node
              key={child.id}
              node={child}
              depth={depth + 1}
              selected={selected}
              impliedBy={checked ? node.id : null}
              expanded={expanded}
              onExpand={onExpand}
              onToggle={onToggle}
            />
          ))}
        </ul>
      )}
    </li>
  )
}

// collapsible genre tree with a checkbox per node; selected = ticked genre ids, onChange(nextIds)
export default function GenreFilterTree({ tree, selected, onChange }) {
  const [expanded, setExpanded] = useState(() => new Set(ancestorsOfSelected(tree, selected)))
  const [showAll, setShowAll] = useState(false)
  const roots = showAll ? tree : tree.slice(0, ROOTS_SHOWN)

  function expand(id) {
    setExpanded((previous) => {
      const next = new Set(previous)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  // ticking a genre drops its ticked descendants: the parent already covers them
  function toggle(node) {
    if (selected.includes(node.id)) return onChange(selected.filter((id) => id !== node.id))
    const covered = new Set(descendantIds(node))
    onChange([...selected.filter((id) => !covered.has(id)), node.id])
  }

  return (
    <div>
      <ul>
        {roots.map((node) => (
          <Node
            key={node.id}
            node={node}
            depth={0}
            selected={selected}
            impliedBy={null}
            expanded={expanded}
            onExpand={expand}
            onToggle={toggle}
          />
        ))}
      </ul>
      {tree.length > ROOTS_SHOWN && (
        <button type="button" onClick={() => setShowAll(!showAll)} className="mt-1 ml-7 text-sm font-semibold text-accent hover:underline">
          {showAll ? 'Thu gọn' : `Xem thêm ${tree.length - ROOTS_SHOWN} thể loại`}
        </button>
      )}
    </div>
  )
}
