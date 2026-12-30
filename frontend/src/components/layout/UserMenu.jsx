import Divider from '@mui/material/Divider'
import ListItemIcon from '@mui/material/ListItemIcon'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import { ChevronDown, Compass, LayoutDashboard, LogOut } from 'lucide-react'
import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useNavigate } from 'react-router'
import { logout } from '../../features/auth/authSlice'
import { ROLE_LABELS } from '../../features/auth/roles'
import Avatar from '../Avatar'
import { ACCOUNT_LINKS, staffHome, visibleLinks } from './navItems'

// inStaffArea: inside AdminLayout, offer a way back to the reader site instead of into the staff area
export default function UserMenu({ inStaffArea = false }) {
  const user = useSelector((state) => state.auth.user)
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const [anchor, setAnchor] = useState(null)
  const close = () => setAnchor(null)
  const staffTo = staffHome(user)

  async function handleLogout() {
    close()
    await dispatch(logout())
    navigate('/login')
  }

  return (
    <>
      <button
        type="button"
        onClick={(e) => setAnchor(e.currentTarget)}
        className="flex items-center gap-2 rounded-full border border-line bg-surface py-1 pr-1 pl-1 transition-colors sm:pr-2.5 hover:bg-surface-2"
        aria-haspopup="menu"
        aria-expanded={Boolean(anchor)}
        aria-label="Mở menu tài khoản"
      >
        <Avatar name={user.fullName} src={user.avatarUrl} size={30} />
        <span className="hidden max-w-32 truncate text-sm font-semibold lg:block">{user.fullName}</span>
        <ChevronDown size={16} className="text-muted max-sm:hidden" aria-hidden="true" />
      </button>
      <Menu
        anchorEl={anchor}
        open={Boolean(anchor)}
        onClose={close}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{ paper: { className: 'mt-2 min-w-60 !rounded-2xl', elevation: 1 } }}
      >
        <div className="flex items-center gap-3 px-4 pt-2 pb-3">
          <Avatar name={user.fullName} src={user.avatarUrl} size={40} />
          <div className="min-w-0">
            <p className="truncate font-semibold">{user.fullName}</p>
            <p className="truncate text-xs text-muted">{ROLE_LABELS[user.role]}</p>
          </div>
        </div>
        <Divider />
        {visibleLinks(ACCOUNT_LINKS, user).map(({ to, label, icon: Icon }) => (
          <MenuItem key={to} component={Link} to={to} onClick={close}>
            <ListItemIcon>
              <Icon size={18} />
            </ListItemIcon>
            {label}
          </MenuItem>
        ))}
        {inStaffArea ? (
          <MenuItem component={Link} to="/" onClick={close}>
            <ListItemIcon>
              <Compass size={18} />
            </ListItemIcon>
            Về trang bạn đọc
          </MenuItem>
        ) : (
          staffTo && (
            <MenuItem component={Link} to={staffTo} onClick={close}>
              <ListItemIcon>
                <LayoutDashboard size={18} />
              </ListItemIcon>
              Khu làm việc
            </MenuItem>
          )
        )}
        <Divider />
        <MenuItem onClick={handleLogout} className="!text-[#d92d20] dark:!text-[#f97066]">
          <ListItemIcon className="!text-inherit">
            <LogOut size={18} />
          </ListItemIcon>
          Đăng xuất
        </MenuItem>
      </Menu>
    </>
  )
}
