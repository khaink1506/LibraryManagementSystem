// the 8 biggest top-level genres; sub-genres fill in when there are fewer than 8 top-level ones
export function pickGenres(tree) {
  const bySize = (a, b) => b.bookCount - a.bookCount
  const roots = [...tree].sort(bySize)
  const children = tree.flatMap((node) => node.children).sort(bySize)
  return [...roots, ...children].slice(0, 8)
}
