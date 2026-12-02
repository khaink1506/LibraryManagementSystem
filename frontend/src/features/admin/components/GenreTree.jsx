import IconButton from '@mui/material/IconButton'
import Tooltip from '@mui/material/Tooltip'
import { ChevronRight, GripVertical, Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { GenreIcon } from '../genreStyle'

// Nested genre tree with expand/collapse, hover actions and native HTML5 drag-and-drop ("drop on a row = move under it").
// isExpanded(id), canDrop(targetId) and the on* callbacks come from the page, which owns all state.
export default function GenreTree({ nodes, selectedId, isExpanded, onToggle, onSelect, onAddChild, onDelete, drag }) {
  return (
    <ul role="tree" aria-label="Cây thể loại">
      {nodes.map((node) => (
        <TreeNode
          key={node.id}
          node={node}
          depth={0}
          {...{ selectedId, isExpanded, onToggle, onSelect, onAddChild, onDelete, drag }}
        />
      ))}
    </ul>
  )
}

function TreeNode({ node, depth, selectedId, isExpanded, onToggle, onSelect, onAddChild, onDelete, drag }) {
  const [over, setOver] = useState(false)
  const hasChildren = node.children.length > 0
  const expanded = hasChildren && isExpanded(node.id)
  const selected = node.id === selectedId
  const droppable = drag.draggingId != null && drag.canDrop(node.id)

  return (
    <li role="treeitem" aria-expanded={hasChildren ? expanded : undefined} aria-selected={selected}>
      <div
        draggable
        onDragStart={(event) => {
          event.dataTransfer.effectAllowed = 'move'
          event.dataTransfer.setData('text/plain', String(node.id)) // Firefox only starts a drag when data is set
          drag.onStart(node.id)
        }}
        onDragEnd={drag.onEnd}
        onDragOver={(event) => {
          if (!droppable) return
          event.preventDefault()
          setOver(true)
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(event) => {
          event.preventDefault()
          setOver(false)
          if (droppable) drag.onDrop(node.id)
        }}
        className={`group flex min-h-10 items-center gap-1.5 rounded-control pr-1 transition-colors ${
          over ? 'bg-accent/15 ring-2 ring-accent' : selected ? 'bg-accent/10' : 'hover:bg-surface-2'
        } ${drag.draggingId === node.id ? 'opacity-40' : ''} ${node.active ? '' : 'text-muted'}`}
        style={{ paddingLeft: depth * 20 + 4 }}
      >
        <GripVertical size={14} className="shrink-0 cursor-grab text-muted opacity-0 group-hover:opacity-100" aria-hidden="true" />
        {hasChildren ? (
          <button
            type="button"
            onClick={() => onToggle(node.id)}
            className="flex size-6 shrink-0 items-center justify-center rounded-md text-muted hover:bg-surface-2"
            aria-label={expanded ? `Thu gọn ${node.name}` : `Mở rộng ${node.name}`}
          >
            <ChevronRight size={16} className={`transition-transform ${expanded ? 'rotate-90' : ''}`} />
          </button>
        ) : (
          <span className="size-6 shrink-0" />
        )}
        <button type="button" onClick={() => onSelect(node.id)} className="flex min-w-0 flex-1 items-center gap-2 py-1.5 text-left">
          <span
            className="flex size-6 shrink-0 items-center justify-center rounded-md"
            style={{ color: node.color ?? 'var(--accent)', background: `color-mix(in srgb, ${node.color ?? 'var(--accent)'} 14%, transparent)` }}
          >
            <GenreIcon name={node.icon} size={14} aria-hidden="true" />
          </span>
          <span className={`min-w-0 flex-1 truncate ${selected ? 'font-semibold' : 'font-medium'}`}>{node.name}</span>
          {!node.active && <span className="chip chip-neutral shrink-0">Tắt</span>}
          <span className="tabular shrink-0 text-xs text-muted" title={`${node.bookCount} sách (gồm cả thể loại con)`}>
            {node.bookCount}
          </span>
        </button>
        <div className="flex shrink-0 items-center opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100 pointer-coarse:opacity-100">
          <Tooltip title="Thêm thể loại con">
            <IconButton size="small" onClick={() => onAddChild(node.id)} aria-label={`Thêm thể loại con của ${node.name}`}>
              <Plus size={15} />
            </IconButton>
          </Tooltip>
          <Tooltip title="Sửa">
            <IconButton size="small" onClick={() => onSelect(node.id)} aria-label={`Sửa ${node.name}`}>
              <Pencil size={14} />
            </IconButton>
          </Tooltip>
          <Tooltip title="Xóa">
            <IconButton size="small" color="error" onClick={() => onDelete(node)} aria-label={`Xóa ${node.name}`}>
              <Trash2 size={14} />
            </IconButton>
          </Tooltip>
        </div>
      </div>
      {expanded && (
        <ul role="group">
          {node.children.map((child) => (
            <TreeNode
              key={child.id}
              node={child}
              depth={depth + 1}
              {...{ selectedId, isExpanded, onToggle, onSelect, onAddChild, onDelete, drag }}
            />
          ))}
        </ul>
      )}
    </li>
  )
}
