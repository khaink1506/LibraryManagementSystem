import Button from '@mui/material/Button'
import { ArrowLeft, RotateCw } from 'lucide-react'
import { useEffect } from 'react'
import { useRouteError } from 'react-router'

// shown when a page throws while rendering (or its lazy chunk fails to load); details go to the console only
export default function RouteErrorPage() {
  const error = useRouteError()
  useEffect(() => console.error(error), [error])

  return (
    <div role="alert" className="flex flex-col items-center px-4 py-20 text-center">
      <h1 className="text-2xl font-bold tracking-[-0.02em]">Đã có lỗi xảy ra</h1>
      <p className="mt-2 max-w-sm text-muted">Trang này không hiển thị được. Hãy tải lại trang hoặc quay về trang chủ.</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Button variant="contained" size="large" startIcon={<RotateCw size={18} />} onClick={() => window.location.reload()}>
          Tải lại trang
        </Button>
        {/* a plain link on purpose: a full page load clears whatever state broke */}
        <Button href="/" variant="outlined" size="large" startIcon={<ArrowLeft size={18} />}>
          Về trang chủ
        </Button>
      </div>
    </div>
  )
}
