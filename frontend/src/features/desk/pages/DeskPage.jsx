import { Archive, UserSearch } from 'lucide-react'
import { useState } from 'react'
import { toApiError } from '../../../api/errors'
import PageHeader from '../../../components/PageHeader'
import { EmptyState } from '../../../components/StatusStates'
import { toast } from '../../../lib/toast'
import HoldShelf from '../components/HoldShelf'
import MemberPanel from '../components/MemberPanel'
import MemberSearch from '../components/MemberSearch'

function CardTitle({ icon: Icon, children }) {
  return (
    <h2 className="mb-4 flex items-center gap-2.5 font-semibold">
      <span className="flex size-8 items-center justify-center rounded-lg bg-accent/10 text-accent">
        <Icon size={16} aria-hidden="true" />
      </span>
      {children}
    </h2>
  )
}

export default function DeskPage() {
  const [memberId, setMemberId] = useState(null)
  const [refreshKey, setRefreshKey] = useState(0)

  // every desk action: show the outcome, then re-read the member and the hold shelf from the server
  async function run(action, successMessage) {
    try {
      await action()
      toast.success(successMessage)
    } catch (apiError) {
      toast.error(toApiError(apiError).message)
    }
    setRefreshKey((key) => key + 1)
  }

  return (
    <div>
      <PageHeader title="Quầy thủ thư" description="Tìm bạn đọc để giao sách, nhận trả và gia hạn." />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.7fr)]">
        <div className="flex flex-col gap-5">
          <section className="card p-5">
            <CardTitle icon={UserSearch}>Bạn đọc</CardTitle>
            <MemberSearch selectedId={memberId} onSelect={setMemberId} />
          </section>
          <section className="card p-5">
            <CardTitle icon={Archive}>Kệ sách chờ nhận</CardTitle>
            <HoldShelf refreshKey={refreshKey} run={run} onSelectMember={setMemberId} />
          </section>
        </div>
        <section className="card p-5 sm:p-6" aria-live="polite">
          {memberId ? (
            <MemberPanel key={memberId} userId={memberId} refreshKey={refreshKey} run={run} />
          ) : (
            <EmptyState
              icon={UserSearch}
              title="Chưa chọn bạn đọc"
              message="Tìm và chọn một bạn đọc để xem sách đang mượn, phiếu đặt và cho mượn sách."
            />
          )}
        </section>
      </div>
    </div>
  )
}
