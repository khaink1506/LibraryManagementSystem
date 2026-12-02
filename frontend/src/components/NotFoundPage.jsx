import Button from '@mui/material/Button'
import { ArrowLeft } from 'lucide-react'
import { Link } from 'react-router'

export default function NotFoundPage() {
  return (
    <div className="flex flex-col items-center py-20 text-center">
      <p className="text-gradient text-[88px] leading-none font-extrabold tracking-[-0.04em]">404</p>
      <h1 className="mt-4 text-2xl font-bold tracking-[-0.02em]">Không tìm thấy trang</h1>
      <p className="mt-2 max-w-sm text-muted">Trang bạn tìm có thể đã bị xóa hoặc đường dẫn không đúng.</p>
      <Button component={Link} to="/" variant="contained" size="large" startIcon={<ArrowLeft size={18} />} className="!mt-8">
        Về trang chủ
      </Button>
    </div>
  )
}
