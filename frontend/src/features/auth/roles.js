// mirrors the backend RoleHierarchy; only for showing/hiding UI, the backend is what actually enforces access
const RANK = { MEMBER: 1, LIBRARIAN: 2, ADMIN: 3 }

export const ROLE_LABELS = { MEMBER: 'Thành viên', LIBRARIAN: 'Thủ thư', ADMIN: 'Quản trị viên' }

// StatusChip tone per role
export const ROLE_TONES = { ADMIN: 'amber', LIBRARIAN: 'sky', MEMBER: 'neutral' }

export function hasRole(user, role) {
  return Boolean(user) && RANK[user.role] >= RANK[role]
}
