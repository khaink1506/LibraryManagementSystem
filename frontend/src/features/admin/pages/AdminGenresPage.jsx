import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import { FolderTree, MousePointerClick, Plus, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { toApiError } from '../../../api/errors'
import { genreApi } from '../../../api/genreApi'
import { useApiData } from '../../../api/useApiData'
import PageHeader from '../../../components/PageHeader'
import { EmptyState, ErrorState } from '../../../components/StatusStates'
import { toast } from '../../../lib/toast'
import { flattenGenres } from '../../catalog/genreOptions'
import GenreDetailPanel from '../components/GenreDetailPanel'
import GenreTree from '../components/GenreTree'

const subtreeIds = (node) => [node.id, ...node.children.flatMap(subtreeIds)]

// accent- and case-insensitive, so "van hoc" finds "Văn học"
const normalize = (text) => text.normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/gi, 'd').toLowerCase()

// keeps nodes whose name matches, plus the ancestors needed to reach them
function filterTree(nodes, query) {
  return nodes.flatMap((node) => {
    if (normalize(node.name).includes(query)) return [node]
    const children = filterTree(node.children, query)
    return children.length > 0 ? [{ ...node, children }] : []
  })
}

// id -> { node, parentId }: the tree response has no parentId on nodes
function indexTree(nodes, parentId = null, index = new Map()) {
  for (const node of nodes) {
    index.set(node.id, { node, parentId })
    indexTree(node.children, node.id, index)
  }
  return index
}

const toRequest = (node, parentId) => ({
  name: node.name,
  parentId,
  description: node.description,
  icon: node.icon,
  color: node.color,
  active: node.active,
})

export default function AdminGenresPage() {
  const { data: tree, error, loading, reload } = useApiData(genreApi.adminTree)
  // { mode: 'edit', id } | { mode: 'create', parentId } | null
  const [selection, setSelection] = useState(null)
  // bumped after every save/move so the panel re-reads the reloaded node
  const [formVersion, setFormVersion] = useState(0)
  const [collapsed, setCollapsed] = useState(() => new Set())
  const [query, setQuery] = useState('')
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [draggingId, setDraggingId] = useState(null)

  const index = useMemo(() => (tree ? indexTree(tree) : new Map()), [tree])
  const normalizedQuery = normalize(query.trim())
  const visibleTree = tree && normalizedQuery ? filterTree(tree, normalizedQuery) : tree

  const selected = selection?.mode === 'edit' ? index.get(selection.id) : null
  // the edited genre and its descendants cannot be its parent (the backend rejects the cycle anyway)
  const excluded = new Set(selected ? subtreeIds(selected.node) : [])
  const parentOptions = tree ? flattenGenres(tree).filter((option) => !excluded.has(option.id)) : []

  function expand(id) {
    setCollapsed((previous) => {
      const next = new Set(previous)
      next.delete(id)
      return next
    })
  }

  function toggle(id) {
    setCollapsed((previous) => {
      const next = new Set(previous)
      if (!next.delete(id)) next.add(id)
      return next
    })
  }

  async function refresh() {
    await reload()
    setFormVersion((v) => v + 1)
  }

  async function save(values) {
    if (values.parentId != null) expand(values.parentId)
    if (selection.mode === 'create') {
      const created = await genreApi.create(values)
      toast.success(`Đã tạo "${created.name}".`)
      await refresh()
      // only after the reload, so the new node is in the tree when the panel looks it up
      setSelection({ mode: 'edit', id: created.id })
    } else {
      await genreApi.update(selection.id, values)
      toast.success('Đã lưu thể loại.')
      await refresh()
    }
  }

  async function move(id, newParentId) {
    const { node } = index.get(id)
    try {
      await genreApi.update(id, toRequest(node, newParentId))
      toast.success(newParentId == null ? `Đã chuyển "${node.name}" thành thể loại gốc.` : `Đã chuyển "${node.name}" vào "${index.get(newParentId).node.name}".`)
      if (newParentId != null) expand(newParentId)
      await refresh()
    } catch (apiError) {
      toast.error(toApiError(apiError).message)
    }
  }

  async function confirmDelete() {
    const node = deleteTarget
    try {
      await genreApi.remove(node.id)
      toast.success(`Đã xóa "${node.name}".`)
      if (selection?.mode === 'edit' && selection.id === node.id) setSelection(null)
      setDeleteTarget(null)
      await reload()
    } catch (apiError) {
      toast.error(toApiError(apiError).message)
    }
  }

  const draggingParentId = draggingId != null ? index.get(draggingId)?.parentId : undefined
  const draggingSubtree = draggingId != null && index.has(draggingId) ? new Set(subtreeIds(index.get(draggingId).node)) : new Set()
  const drag = {
    draggingId,
    // not onto itself or a descendant (cycle), and not onto its current parent (no-op)
    canDrop: (targetId) => !draggingSubtree.has(targetId) && targetId !== draggingParentId,
    onStart: setDraggingId,
    onEnd: () => setDraggingId(null),
    onDrop: (targetId) => move(draggingId, targetId),
  }

  return (
    <div>
      <PageHeader title="Thể loại" description="Cây thể loại nhiều cấp. Kéo một thể loại thả lên thể loại khác để chuyển vào bên trong." />

      {loading && !tree && (
        <div className="card flex flex-col gap-2 p-4" aria-hidden="true">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="skeleton h-9" style={{ marginLeft: (i % 3) * 24 }} />
          ))}
        </div>
      )}
      {error && !tree && <ErrorState message={error.message} onRetry={reload} />}

      {tree && (
        <div className="grid items-start gap-5 lg:grid-cols-[2fr_3fr]">
          <section className="card flex flex-col gap-3 p-3 sm:p-4 lg:sticky lg:top-20" aria-label="Danh sách thể loại">
            <div className="flex gap-2">
              <label className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-control border border-line bg-surface px-3 focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/20">
                <Search size={16} className="shrink-0 text-muted" aria-hidden="true" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Tìm thể loại..."
                  aria-label="Tìm thể loại"
                  className="h-full min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted"
                />
              </label>
              <Button variant="contained" startIcon={<Plus size={18} />} onClick={() => setSelection({ mode: 'create', parentId: null })}>
                Thêm gốc
              </Button>
            </div>

            {draggingId != null && draggingParentId != null && (
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault()
                  move(draggingId, null)
                }}
                className="rounded-control border-2 border-dashed border-accent/50 p-3 text-center text-sm text-accent"
              >
                Thả vào đây để thành thể loại gốc
              </div>
            )}

            {tree.length === 0 ? (
              <EmptyState icon={FolderTree} title="Chưa có thể loại nào" message="Hãy thêm thể loại gốc đầu tiên." />
            ) : visibleTree.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted">Không có thể loại nào khớp "{query}".</p>
            ) : (
              <div className="max-h-[70vh] overflow-y-auto">
                <GenreTree
                  nodes={visibleTree}
                  selectedId={selection?.mode === 'edit' ? selection.id : null}
                  // while searching, show every match without needing to expand
                  isExpanded={(id) => Boolean(normalizedQuery) || !collapsed.has(id)}
                  onToggle={toggle}
                  onSelect={(id) => setSelection({ mode: 'edit', id })}
                  onAddChild={(parentId) => {
                    expand(parentId)
                    setSelection({ mode: 'create', parentId })
                  }}
                  onDelete={setDeleteTarget}
                  drag={drag}
                />
              </div>
            )}
          </section>

          <section aria-label="Chi tiết thể loại">
            {selection && (selection.mode === 'create' || selected) ? (
              <GenreDetailPanel
                key={`${selection.mode}-${selection.id ?? selection.parentId}-${formVersion}`}
                node={selected?.node ?? null}
                parentId={selected ? selected.parentId : selection.parentId}
                parentOptions={parentOptions}
                onSave={save}
                onCancel={() => (selection.mode === 'create' ? setSelection(null) : setFormVersion((v) => v + 1))}
                onDelete={setDeleteTarget}
              />
            ) : (
              <div className="card">
                <EmptyState icon={MousePointerClick} title="Chọn một thể loại" message="Bấm vào một thể loại bên trái để xem và sửa chi tiết." />
              </div>
            )}
          </section>
        </div>
      )}

      {deleteTarget && <DeleteGenreDialog node={deleteTarget} onClose={() => setDeleteTarget(null)} onConfirm={confirmDelete} />}
    </div>
  )
}

// the backend refuses to delete a genre with children or books, so explain why instead of letting it fail
function DeleteGenreDialog({ node, onClose, onConfirm }) {
  const [busy, setBusy] = useState(false)
  const childCount = node.children.length
  const blocked = childCount > 0 || node.bookCount > 0

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle>Xóa thể loại "{node.name}"?</DialogTitle>
      <DialogContent className="flex flex-col gap-3">
        {childCount > 0 && (
          <Alert severity="warning">
            Thể loại này có {childCount} thể loại con. Hãy chuyển chúng sang thể loại khác hoặc xóa chúng trước.
          </Alert>
        )}
        {node.bookCount > 0 && (
          <Alert severity="warning">
            Có {node.bookCount} sách thuộc thể loại này{childCount > 0 ? ' (gồm cả thể loại con)' : ''}. Hãy gỡ thể loại khỏi các sách đó trước, hoặc tắt thể loại thay vì xóa.
          </Alert>
        )}
        {!blocked && <p className="text-sm text-muted">Thao tác này không thể hoàn tác.</p>}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>{blocked ? 'Đóng' : 'Hủy'}</Button>
        {!blocked && (
          <Button
            color="error"
            variant="contained"
            disabled={busy}
            onClick={async () => {
              setBusy(true)
              await onConfirm()
              setBusy(false)
            }}
          >
            Xóa
          </Button>
        )}
      </DialogActions>
    </Dialog>
  )
}
