import { useEffect, useState } from 'react'
import { useSelector } from 'react-redux'
import { useLocation } from 'react-router'
import { bookApi } from '../../../api/bookApi'
import { genreApi } from '../../../api/genreApi'
import { useApiData } from '../../../api/useApiData'
import { hasRole } from '../../auth/roles'
import BookRow from '../components/home/BookRow'
import BorrowGuide from '../components/home/BorrowGuide'
import GenreTiles from '../components/home/GenreTiles'
import Hero from '../components/home/Hero'
import { pickGenres } from '../components/home/pickGenres'
import QuickFilters from '../components/home/QuickFilters'
import ReaderBento from '../components/home/ReaderBento'

const NEW_COUNT = 12
const POPULAR_COUNT = 6
const loadNewArrivals = () => bookApi.search({ size: NEW_COUNT, sort: 'createdAt,desc' })

// popular() only counts the last 30 days; pad with all-time most borrowed so the row is always full
const loadPopular = async () => {
  const top = await bookApi.popular()
  if (top.length >= POPULAR_COUNT) return { books: top.slice(0, POPULAR_COUNT), padded: false }
  const more = await bookApi.search({ size: POPULAR_COUNT * 2, sort: 'loanCount,desc' })
  const ids = new Set(top.map((b) => b.id))
  const books = [...top, ...more.content.filter((b) => !ids.has(b.id))].slice(0, POPULAR_COUNT)
  return { books, padded: books.length > top.length }
}

export default function HomePage() {
  const user = useSelector((state) => state.auth.user)
  const isReader = hasRole(user, 'MEMBER')
  const { hash } = useLocation()

  const newArrivals = useApiData(loadNewArrivals)
  const popular = useApiData(loadPopular)
  const genres = useApiData(genreApi.tree)
  const [bentoLoaded, setBentoLoaded] = useState(false)

  // /#the-loai and /#huong-dan-muon: scroll once everything above the target has its final height
  const loaded = !newArrivals.loading && !popular.loading && !genres.loading && (!isReader || bentoLoaded)
  useEffect(() => {
    if (hash && loaded) document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth' })
  }, [hash, loaded])

  const books = newArrivals.data?.content ?? []
  const coverBooks = books.filter((book) => book.coverUrl).concat(books.filter((book) => !book.coverUrl))

  return (
    <div className="flex flex-col gap-16 sm:gap-20">
      <div className="flex flex-col gap-3">
        <Hero books={coverBooks.slice(0, 3)} />
        <QuickFilters genres={pickGenres(genres.data ?? []).slice(0, 4)} />
      </div>

      {(newArrivals.loading || books.length > 0) && (
        <BookRow
          id="new-title"
          title="Sách mới về"
          subtitle="Những đầu sách vừa được thêm vào thư viện."
          to="/books"
          books={books}
          loading={newArrivals.loading}
          grid
          skeletonCount={NEW_COUNT}
        />
      )}

      {isReader && <ReaderBento onLoaded={setBentoLoaded} />}

      {popular.data?.books.length > 0 && (
        <BookRow
          id="popular-title"
          title="Phổ biến tháng này"
          subtitle={popular.data.padded ? 'Được bạn đọc mượn nhiều nhất.' : 'Được mượn nhiều nhất trong 30 ngày qua.'}
          books={popular.data.books}
          grid
        />
      )}

      {genres.data && <GenreTiles tree={genres.data} />}

      <BorrowGuide />
    </div>
  )
}
