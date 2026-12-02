import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import IconButton from '@mui/material/IconButton'
import MenuItem from '@mui/material/MenuItem'
import Pagination from '@mui/material/Pagination'
import TextField from '@mui/material/TextField'
import Tooltip from '@mui/material/Tooltip'
import { Eye, Lock, LockOpen, UserCog, Users } from 'lucide-react'
import { useCallback, useState } from 'react'
import { useSelector } from 'react-redux'
import { useSearchParams } from 'react-router'
import { toApiError } from '../../../api/errors'
import { useApiData } from '../../../api/useApiData'
import { userApi } from '../../../api/userApi'
import Avatar from '../../../components/Avatar'
import DataTable, { TableSkeleton } from '../../../components/DataTable'
import PageHeader from '../../../components/PageHeader'
import SearchField from '../../../components/SearchField'
import StatusChip from '../../../components/StatusChip'
import { EmptyState, ErrorState } from '../../../components/StatusStates'
import { toast } from '../../../lib/toast'
import { ROLE_LABELS, ROLE_TONES } from '../../auth/roles'
import { formatMoney } from '../../membership/format'
import UserDetailDrawer from '../components/UserDetailDrawer'
import { LoginType } from '../components/userBadges'

// blocking signs the user out and gives away the copies held for them, so it is confirmed first
function StatusDialog({ row, onClose, onDone }) {
  const [state, setState] = useState({ busy: false, error: null })
  const block = row.enabled
  const name = row.user.fullName

  async function submit() {
    setState({ busy: true, error: null })
    try {
      await userApi.setStatus(row.user.id, !block)
      onDone(block ? `Đã khóa tài khoản ${name}.` : `Đã mở khóa tài khoản ${name}.`)
    } catch (apiError) {
      setState({ busy: false, error: toApiError(apiError) })
    }
  }

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle>{block ? `Khóa tài khoản ${name}?` : `Mở khóa tài khoản ${name}?`}</DialogTitle>
      <DialogContent className="flex flex-col gap-3 text-sm">
        {block ? (
          <ul className="list-disc space-y-1 pl-5">
            <li>Người dùng bị đăng xuất và không đăng nhập được nữa.</li>
            <li>Không thể mượn hay đặt sách.</li>
            <li>Các lượt đặt trước đang mở bị hủy; sách đang giữ chuyển cho người kế tiếp.</li>
            {row.activeLoans > 0 && <li>{row.activeLoans} cuốn đang mượn vẫn phải trả như bình thường.</li>}
          </ul>
        ) : (
          <p>Người dùng đăng nhập và mượn sách lại được. Các lượt đặt trước đã bị hủy không được khôi phục.</p>
        )}
        {state.error && <Alert severity="error">{state.error.message}</Alert>}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Hủy</Button>
        <Button variant="contained" color={block ? 'error' : 'primary'} onClick={submit} disabled={state.busy}>
          {block ? 'Khóa tài khoản' : 'Mở khóa'}
        </Button>
      </DialogActions>
    </Dialog>
  )
}

export default function AdminUsersPage() {
  const me = useSelector((state) => state.auth.user)
  const [params, setParams] = useSearchParams()
  const query = params.toString()
  const [searchText, setSearchText] = useState(params.get('q') ?? '')
  const loadUsers = useCallback(() => userApi.adminSearch(Object.fromEntries(new URLSearchParams(query))), [query])
  const users = useApiData(loadUsers)
  // { id, tab } of the open drawer; the row itself is read from the latest list so it stays fresh after changes
  const [drawer, setDrawer] = useState(null)
  const [statusRow, setStatusRow] = useState(null)

  function updateFilters(changes) {
    const next = new URLSearchParams(params)
    Object.entries(changes).forEach(([key, value]) => (value ? next.set(key, value) : next.delete(key)))
    if (!('page' in changes)) next.delete('page')
    setParams(next)
  }

  const rows = users.data?.content ?? []
  const drawerRow = drawer && (rows.find((row) => row.user.id === drawer.id) ?? drawer.row)

  const columns = [
    {
      key: 'name',
      header: 'Người dùng',
      render: ({ user }) => (
        <div className="flex min-w-0 items-center gap-3">
          <Avatar name={user.fullName} src={user.avatarUrl} size={34} />
          <div className="min-w-0">
            <p className="max-w-52 truncate font-semibold">
              {user.fullName}
              {user.id === me?.id && <span className="ml-1.5 text-xs font-normal text-muted">(bạn)</span>}
            </p>
            <p className="max-w-52 truncate text-xs text-muted">{user.email}</p>
          </div>
        </div>
      ),
    },
    { key: 'role', header: 'Vai trò', render: ({ user }) => <StatusChip tone={ROLE_TONES[user.role]}>{ROLE_LABELS[user.role]}</StatusChip> },
    { key: 'login', header: 'Đăng nhập', render: (row) => <LoginType googleLinked={row.googleLinked} withLabel /> },
    { key: 'plan', header: 'Gói', render: (row) => <span className={row.defaultPlan ? 'text-muted' : 'font-medium'}>{row.planName}</span> },
    { key: 'loans', header: 'Đang mượn', align: 'right', render: (row) => <span className="tabular">{row.activeLoans}</span> },
    {
      key: 'fines',
      header: 'Nợ phạt',
      align: 'right',
      render: (row) =>
        row.outstandingFinesMinor > 0 ? (
          <span className="tabular font-semibold text-[#d92d20] dark:text-[#f97066]">{formatMoney(row.outstandingFinesMinor)}</span>
        ) : (
          <span className="text-muted">—</span>
        ),
    },
    {
      key: 'status',
      header: 'Trạng thái',
      render: (row) => (row.enabled ? <StatusChip tone="green">Hoạt động</StatusChip> : <StatusChip tone="red">Đã khóa</StatusChip>),
    },
  ]

  function actions(row) {
    const self = row.user.id === me?.id
    return (
      <span className="inline-flex items-center gap-0.5">
        <Tooltip title="Xem chi tiết">
          <IconButton size="small" onClick={() => setDrawer({ id: row.user.id, row, tab: 'profile' })} aria-label={`Xem ${row.user.fullName}`}>
            <Eye size={17} />
          </IconButton>
        </Tooltip>
        <Tooltip title={self ? 'Không thể đổi vai trò của chính mình' : 'Đổi vai trò'}>
          <span>
            <IconButton size="small" disabled={self} onClick={() => setDrawer({ id: row.user.id, row, tab: 'profile' })} aria-label={`Đổi vai trò của ${row.user.fullName}`}>
              <UserCog size={17} />
            </IconButton>
          </span>
        </Tooltip>
        <Tooltip title={self ? 'Không thể tự khóa chính mình' : row.enabled ? 'Khóa tài khoản' : 'Mở khóa'}>
          <span>
            <IconButton
              size="small"
              color={row.enabled ? 'error' : 'default'}
              disabled={self}
              onClick={() => setStatusRow(row)}
              aria-label={`${row.enabled ? 'Khóa' : 'Mở khóa'} ${row.user.fullName}`}
            >
              {row.enabled ? <Lock size={16} /> : <LockOpen size={16} />}
            </IconButton>
          </span>
        </Tooltip>
      </span>
    )
  }

  return (
    <div>
      <PageHeader title="Người dùng" description="Vai trò, gói thành viên, lượt mượn và tình trạng tài khoản của từng người." />
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <div className="w-full sm:w-80">
          <SearchField value={searchText} onChange={setSearchText} onSubmit={() => updateFilters({ q: searchText.trim() })} placeholder="Tìm theo email hoặc họ tên" />
        </div>
        <TextField select size="small" label="Vai trò" className="min-w-40" value={params.get('role') ?? ''} onChange={(e) => updateFilters({ role: e.target.value })}>
          <MenuItem value="">Tất cả</MenuItem>
          {Object.entries(ROLE_LABELS).map(([value, label]) => (
            <MenuItem key={value} value={value}>
              {label}
            </MenuItem>
          ))}
        </TextField>
        <TextField select size="small" label="Trạng thái" className="min-w-40" value={params.get('status') ?? ''} onChange={(e) => updateFilters({ status: e.target.value })}>
          <MenuItem value="">Tất cả</MenuItem>
          <MenuItem value="ACTIVE">Hoạt động</MenuItem>
          <MenuItem value="BLOCKED">Đã khóa</MenuItem>
        </TextField>
      </div>

      {users.loading && !users.data && <TableSkeleton />}
      {users.error && <ErrorState message={users.error.message} onRetry={users.reload} />}
      {users.data &&
        (rows.length === 0 ? (
          <EmptyState icon={Users} message="Không tìm thấy người dùng." />
        ) : (
          <DataTable caption="Danh sách người dùng" columns={columns} rows={rows} rowKey={(row) => row.user.id} actions={actions} />
        ))}
      {users.data?.totalPages > 1 && (
        <div className="mt-6 flex justify-center">
          <Pagination shape="rounded" count={users.data.totalPages} page={users.data.page + 1} onChange={(_, page) => updateFilters({ page: String(page - 1) })} />
        </div>
      )}

      {drawerRow && (
        <UserDetailDrawer
          key={drawer.id}
          row={drawerRow}
          tab={drawer.tab}
          isSelf={drawerRow.user.id === me?.id}
          onClose={() => setDrawer(null)}
          onChanged={users.reload}
        />
      )}
      {statusRow && (
        <StatusDialog
          row={statusRow}
          onClose={() => setStatusRow(null)}
          onDone={(message) => {
            setStatusRow(null)
            toast.success(message)
            users.reload()
          }}
        />
      )}
    </div>
  )
}
