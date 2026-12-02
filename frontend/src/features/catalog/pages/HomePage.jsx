import { useEffect } from 'react'
import { useSelector } from 'react-redux'
import { useLocation } from 'react-router'
import { bookApi } from '../../../api/bookApi'
import { genreApi } from '../../../api/genreApi'
import { membershipApi } from '../../../api/membershipApi'
import { useApiData } from '../../../api/useApiData'
import { hasRole } from '../../auth/roles'
import BookRow from '../components/home/BookRow'
import GenreTiles from '../components/home/GenreTiles'
import Hero from '../components/home/Hero'
import ReaderBento from '../components/home/ReaderBento'
import UpgradeBanner from '../components/home/UpgradeBanner'

const loadNewArrivals = () => bookApi.search({ size: 12, sort: 'createdAt,desc' })
const noSubscription = () => Promise.resolve(null)

export default function HomePage() {
  const user = useSelector((state) => state.auth.user)
  const isReader = hasRole(user, 'MEMBER')
  const { hash } = useLocation()

  const newArrivals = useApiData(loadNewArrivals)
  const popular = useApiData(bookApi.popular)
  const genres = useApiData(genreApi.tree)
  const plans = useApiData(membershipApi.plans)
  const subscription = useApiData(isReader ? membershipApi.mySubscription : noSubscription)

  // "Thể loại" in the navbar links to /#the-loai; the section only exists once the genres have loaded
  useEffect(() => {
    if (hash && genres.data) document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth' })
  }, [hash, genres.data])

  const books = newArrivals.data?.content ?? []
  const coverBooks = books.filter((book) => book.coverUrl).concat(books.filter((book) => !book.coverUrl))

  return (
    <div className="flex flex-col gap-16 sm:gap-20">
      <Hero books={coverBooks.slice(0, 3)} />

      {isReader && <ReaderBento subscription={subscription} />}

      {(newArrivals.loading || books.length > 0) && (
        <BookRow
          id="new-title"
          title="Sách mới về"
          subtitle="Những đầu sách vừa được thêm vào thư viện."
          to="/books"
          books={books}
          loading={newArrivals.loading}
        />
      )}

      {popular.data?.length > 0 && (
        <BookRow id="popular-title" title="Phổ biến tháng này" subtitle="Được mượn nhiều nhất trong 30 ngày qua." books={popular.data} />
      )}

      {genres.data && <GenreTiles tree={genres.data} />}

      {plans.data && !subscription.loading && <UpgradeBanner plans={plans.data} currentPlanId={subscription.data?.plan.id ?? null} />}
    </div>
  )
}
