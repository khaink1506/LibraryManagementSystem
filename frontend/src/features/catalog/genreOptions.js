// depth-first [{ id, label }] for dropdowns, indented with "— " to show the hierarchy
export function flattenGenres(nodes, depth = 0) {
  return nodes.flatMap((node) => [
    { id: node.id, label: `${'— '.repeat(depth)}${node.name}` },
    ...flattenGenres(node.children, depth + 1),
  ])
}

// [{ id, name }] from the top-level genre down to `id`, or [] when the id is not in the tree
export function genrePath(nodes, id) {
  for (const node of nodes) {
    if (node.id === id) return [{ id: node.id, name: node.name }]
    const below = genrePath(node.children, id)
    if (below.length > 0) return [{ id: node.id, name: node.name }, ...below]
  }
  return []
}
