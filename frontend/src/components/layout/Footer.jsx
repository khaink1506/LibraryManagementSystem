import { Link } from 'react-router'
import Brand from './Brand'

const YEAR = new Date().getFullYear()

function Column({ title, children }) {
  return (
    <div>
      <h2 className="text-sm font-semibold text-fg">{title}</h2>
      <ul className="mt-4 space-y-2.5 text-sm text-muted">{children}</ul>
    </div>
  )
}

export default function Footer() {
  return (
    <footer className="hidden border-t border-line md:block">
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-10 px-6 pt-14 pb-10">
        <Column title="Về thư viện">
          <li>
            <Brand />
          </li>
          <li className="leading-relaxed">Tra cứu và theo dõi sách của thư viện ở cùng một nơi.</li>
          <li>Giờ mở cửa: 8:00 – 20:00, thứ Hai đến thứ Bảy</li>
        </Column>

        <Column title="Liên kết">
          {[
            ['/books', 'Kho sách'],
            ['/#the-loai', 'Thể loại'],
            ['/#huong-dan-muon', 'Hướng dẫn mượn'],
            ['/me/loans', 'Sách đang mượn'],
          ].map(([to, label]) => (
            <li key={to}>
              <Link to={to} className="transition-colors hover:text-fg">
                {label}
              </Link>
            </li>
          ))}
        </Column>
      </div>
      <div className="border-t border-line">
        <p className="mx-auto max-w-7xl px-6 py-5 text-sm text-muted">© {YEAR} KHK Library. Tra cứu online, mượn và trả tại quầy.</p>
      </div>
    </footer>
  )
}
