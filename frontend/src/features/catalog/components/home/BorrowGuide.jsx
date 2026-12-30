import { CalendarCheck, ConciergeBell, Search } from 'lucide-react'
import { SectionHeading } from './BookRow'

// no day or book counts here: the limits come from the library's configuration
const STEPS = [
  { icon: Search, title: 'Tìm sách online', text: 'Tra cứu kho sách và xem sách còn trên kệ hay không.' },
  { icon: ConciergeBell, title: 'Đến quầy mượn sách', text: 'Mang theo tài khoản của bạn, thủ thư sẽ cho mượn tại quầy.' },
  { icon: CalendarCheck, title: 'Nhận & trả đúng hạn', text: 'Theo dõi hạn trả và tự gia hạn trong mục “Đang mượn”.' },
]

export default function BorrowGuide() {
  return (
    <section aria-labelledby="guide-title" id="huong-dan-muon" className="scroll-mt-24">
      <SectionHeading id="guide-title" title="Hướng dẫn mượn sách nhanh" />
      <ol className="grid gap-4 md:grid-cols-3">
        {STEPS.map(({ icon: Icon, title, text }, i) => (
          <li key={title} className="card p-5">
            <div className="flex items-center justify-between">
              <span className="flex size-10 items-center justify-center rounded-xl bg-accent/10 text-accent">
                <Icon size={20} aria-hidden="true" />
              </span>
              <span className="tabular text-2xl font-extrabold text-muted/40" aria-hidden="true">
                {i + 1}
              </span>
            </div>
            <h3 className="mt-4 font-bold">{title}</h3>
            <p className="mt-1 text-sm text-muted">{text}</p>
          </li>
        ))}
      </ol>
    </section>
  )
}
