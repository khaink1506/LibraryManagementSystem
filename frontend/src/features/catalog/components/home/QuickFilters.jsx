import { Link } from 'react-router'

// shortcuts into the catalog, using the URL params it already understands
export default function QuickFilters({ genres }) {
  const chips = [
    ['/books', 'Tất cả'],
    ['/books?availability=AVAILABLE', 'Còn sách sẵn'],
    ['/books?sort=createdAt,desc', 'Mới về'],
    ...genres.map((genre) => [`/books?genreId=${genre.id}`, genre.name]),
  ]

  return (
    <nav aria-label="Lọc nhanh">
      {/* py-1: room for the focus ring inside the scroll box */}
      <ul className="flex gap-2 overflow-x-auto py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {chips.map(([to, label]) => (
          <li key={to} className="shrink-0">
            <Link to={to} className="block rounded-full border border-line bg-surface px-3.5 py-1.5 text-sm transition-colors hover:border-accent/40">
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}
