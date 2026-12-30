import { Mail, MapPin, Phone } from 'lucide-react'
import { Link } from 'react-router'
import Brand from './Brand'

const YEAR = new Date().getFullYear()

// lucide has no brand logos, so the three social icons are small inline SVGs
const SOCIALS = [
  {
    label: 'Facebook',
    href: 'https://facebook.com',
    path: 'M13.5 22v-8h2.7l.4-3.2h-3.1V8.8c0-.9.3-1.5 1.6-1.5h1.6V4.4A21 21 0 0 0 14.4 4c-2.4 0-4 1.4-4 4.1v2.7H7.7V14h2.7v8h3.1Z',
  },
  {
    label: 'Instagram',
    href: 'https://instagram.com',
    path: 'M12 7.4a4.6 4.6 0 1 0 0 9.2 4.6 4.6 0 0 0 0-9.2Zm0 7.6a3 3 0 1 1 0-6 3 3 0 0 1 0 6Zm5.9-7.8a1.1 1.1 0 1 1-2.2 0 1.1 1.1 0 0 1 2.2 0ZM21 7.3c-.1-1.6-.4-3-1.6-4.1C18.3 2 16.9 1.7 15.3 1.6c-1.7-.1-6.9-.1-8.6 0-1.6.1-3 .4-4.1 1.6S1.7 5.7 1.6 7.3c-.1 1.7-.1 6.9 0 8.6.1 1.6.4 3 1.6 4.1s2.5 1.5 4.1 1.6c1.7.1 6.9.1 8.6 0 1.6-.1 3-.4 4.1-1.6s1.5-2.5 1.6-4.1c.1-1.7.1-6.9 0-8.6Zm-2.2 10.4a3.3 3.3 0 0 1-1.9 1.9c-1.3.5-4.4.4-4.9.4s-3.6.1-4.9-.4a3.3 3.3 0 0 1-1.9-1.9c-.5-1.3-.4-4.4-.4-4.9s-.1-3.6.4-4.9a3.3 3.3 0 0 1 1.9-1.9c1.3-.5 4.4-.4 4.9-.4s3.6-.1 4.9.4a3.3 3.3 0 0 1 1.9 1.9c.5 1.3.4 4.4.4 4.9s.1 3.6-.4 4.9Z',
  },
  {
    label: 'YouTube',
    href: 'https://youtube.com',
    path: 'M23 7.2a3 3 0 0 0-2.1-2.1C19 4.6 12 4.6 12 4.6s-7 0-8.9.5A3 3 0 0 0 1 7.2 31 31 0 0 0 .5 12a31 31 0 0 0 .5 4.8 3 3 0 0 0 2.1 2.1c1.9.5 8.9.5 8.9.5s7 0 8.9-.5a3 3 0 0 0 2.1-2.1 31 31 0 0 0 .5-4.8 31 31 0 0 0-.5-4.8ZM9.8 15V9l5.7 3-5.7 3Z',
  },
]

function Column({ title, children }) {
  return (
    <div>
      <h2 className="text-sm font-semibold text-fg">{title}</h2>
      <ul className="mt-4 space-y-2.5 text-sm text-muted">{children}</ul>
    </div>
  )
}

// shortcut: address, phone, email and social links are placeholders; replace them with the library's real details
export default function Footer() {
  return (
    <footer className="hidden border-t border-line md:block">
      <div className="mx-auto grid max-w-7xl grid-cols-4 gap-10 px-6 pt-14 pb-10">
        <Column title="Về thư viện">
          <li>
            <Brand />
          </li>
          <li className="leading-relaxed">Tra cứu và theo dõi sách của thư viện ở cùng một nơi.</li>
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

        <Column title="Liên hệ">
          <li className="flex gap-2.5">
            <MapPin size={16} className="mt-0.5 shrink-0" aria-hidden="true" /> 123 Đường Sách, Quận 1, TP. Hồ Chí Minh
          </li>
          <li className="flex gap-2.5">
            <Phone size={16} className="mt-0.5 shrink-0" aria-hidden="true" /> 028 1234 5678
          </li>
          <li className="flex gap-2.5">
            <Mail size={16} className="mt-0.5 shrink-0" aria-hidden="true" /> lienhe@thuvien.local
          </li>
        </Column>

        <Column title="Theo dõi chúng tôi">
          <li className="flex gap-2">
            {SOCIALS.map(({ label, href, path }) => (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noreferrer"
                aria-label={label}
                className="flex size-10 items-center justify-center rounded-control border border-line text-muted transition-colors hover:border-accent/40 hover:text-accent"
              >
                <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
                  <path d={path} />
                </svg>
              </a>
            ))}
          </li>
          <li>Giờ mở cửa: 8:00 – 20:00, thứ Hai đến thứ Bảy</li>
        </Column>
      </div>
      <div className="border-t border-line">
        <p className="mx-auto max-w-7xl px-6 py-5 text-sm text-muted">© {YEAR} Thư viện. Tra cứu online, mượn và trả tại quầy.</p>
      </div>
    </footer>
  )
}
