import MenuItem from '@mui/material/MenuItem'
import Pagination from '@mui/material/Pagination'
import TextField from '@mui/material/TextField'
import { CalendarRange } from 'lucide-react'
import { useCallback, useState } from 'react'
import { membershipApi } from '../../../api/membershipApi'
import { useApiData } from '../../../api/useApiData'
import Avatar from '../../../components/Avatar'
import DataTable, { TableSkeleton } from '../../../components/DataTable'
import SearchField from '../../../components/SearchField'
import StatusChip from '../../../components/StatusChip'
import { EmptyState, ErrorState } from '../../../components/StatusStates'
import { formatDate } from '../../membership/format'

const STATUS = {
  ACTIVE: { label: 'Đang hoạt động', tone: 'green' },
  EXPIRED: { label: 'Hết hạn', tone: 'neutral' },
  CANCELLED: { label: 'Đã hủy', tone: 'red' },
}

// every reader's subscriptions; plans: the plan list already loaded by the page (for the plan filter)
export default function SubscriptionsTable({ plans }) {
  const [filters, setFilters] = useState({ status: '', planId: '', q: '', page: 0 })
  const [searchText, setSearchText] = useState('')
  const load = useCallback(
    () =>
      membershipApi.subscriptions({
        status: filters.status || undefined,
        planId: filters.planId || undefined,
        q: filters.q || undefined,
        page: filters.page,
      }),
    [filters],
  )
  const subscriptions = useApiData(load)
  const update = (changes) => setFilters((previous) => ({ ...previous, page: 0, ...changes }))
  const rows = subscriptions.data?.content ?? []

  const columns = [
    {
      key: 'member',
      header: 'Bạn đọc',
      render: (s) => (
        <div className="flex min-w-0 items-center gap-2.5">
          <Avatar name={s.memberName} src={s.memberAvatarUrl} size={30} />
          <div className="min-w-0">
            <p className="max-w-48 truncate font-medium">{s.memberName}</p>
            <p className="max-w-48 truncate text-xs text-muted">{s.memberEmail}</p>
          </div>
        </div>
      ),
    },
    { key: 'plan', header: 'Gói', render: (s) => <span className={s.defaultPlan ? 'text-muted' : 'font-medium'}>{s.planName}</span> },
    { key: 'start', header: 'Bắt đầu', render: (s) => <span className="tabular whitespace-nowrap">{formatDate(s.startsAt)}</span> },
    { key: 'end', header: 'Hết hạn', render: (s) => <span className="tabular whitespace-nowrap">{formatDate(s.endsAt)}</span> },
    {
      key: 'status',
      header: 'Trạng thái',
      render: (s) => <StatusChip tone={STATUS[s.status].tone}>{STATUS[s.status].label}</StatusChip>,
    },
    {
      key: 'source',
      header: 'Nguồn',
      render: (s) => (
        <span className="text-xs text-muted">{s.assignedBy ? `Gán bởi ${s.assignedBy}` : s.defaultPlan ? 'Mặc định' : 'Bạn đọc tự mua'}</span>
      ),
    },
  ]

  return (
    <section aria-labelledby="subscriptions-title">
      <h2 id="subscriptions-title" className="mb-4 text-lg font-semibold">
        Đăng ký gói của bạn đọc
      </h2>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="w-full sm:w-72">
          <SearchField value={searchText} onChange={setSearchText} onSubmit={() => update({ q: searchText.trim() })} placeholder="Tên hoặc email bạn đọc" />
        </div>
        <TextField select size="small" label="Trạng thái" className="min-w-44" value={filters.status} onChange={(e) => update({ status: e.target.value })}>
          <MenuItem value="">Tất cả</MenuItem>
          {Object.entries(STATUS).map(([value, { label }]) => (
            <MenuItem key={value} value={value}>
              {label}
            </MenuItem>
          ))}
        </TextField>
        <TextField select size="small" label="Gói" className="min-w-44" value={filters.planId} onChange={(e) => update({ planId: e.target.value })}>
          <MenuItem value="">Tất cả gói</MenuItem>
          {(plans ?? []).map((plan) => (
            <MenuItem key={plan.id} value={plan.id}>
              {plan.name}
            </MenuItem>
          ))}
        </TextField>
      </div>

      {subscriptions.loading && !subscriptions.data && <TableSkeleton />}
      {subscriptions.error && <ErrorState message={subscriptions.error.message} onRetry={subscriptions.reload} />}
      {subscriptions.data &&
        (rows.length === 0 ? (
          <EmptyState icon={CalendarRange} message="Không có lượt đăng ký nào khớp bộ lọc." />
        ) : (
          <DataTable caption="Đăng ký gói của bạn đọc" columns={columns} rows={rows} />
        ))}
      {subscriptions.data?.totalPages > 1 && (
        <div className="mt-6 flex justify-center">
          <Pagination
            shape="rounded"
            count={subscriptions.data.totalPages}
            page={subscriptions.data.page + 1}
            onChange={(_, next) => setFilters((previous) => ({ ...previous, page: next - 1 }))}
          />
        </div>
      )}
    </section>
  )
}
