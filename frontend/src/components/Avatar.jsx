function initials(fullName = '') {
  const words = fullName.trim().split(/\s+/)
  // Vietnamese names end with the given name, so use it first
  return ((words.at(-1)?.[0] ?? '') + (words.length > 1 ? words[0][0] : '')).toUpperCase()
}

// src: the uploaded picture (user.avatarUrl); without one, the gradient circle with initials
export default function Avatar({ name, size = 32, src }) {
  if (src) {
    return <img src={src} alt="" className="shrink-0 rounded-full object-cover" style={{ width: size, height: size }} />
  }
  return (
    <span
      className="accent-gradient flex shrink-0 items-center justify-center rounded-full font-semibold text-white"
      style={{ width: size, height: size, fontSize: size * 0.38 }}
      aria-hidden="true"
    >
      {initials(name)}
    </span>
  )
}
