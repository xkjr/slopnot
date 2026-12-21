export function walkNodes(root, visitorKeys, visit) {
  const pending = [root]
  while (pending.length > 0) {
    const node = pending.pop()
    visit(node)
    const keys = visitorKeys[node.type]
    for (let index = keys.length - 1; index >= 0; index -= 1) {
      const value = node[keys[index]]
      if (Array.isArray(value)) {
        for (let item = value.length - 1; item >= 0; item -= 1) {
          if (value[item] !== null) {
            pending.push(value[item])
          }
        }
      } else if (value !== null && value !== undefined) {
        pending.push(value)
      }
    }
  }
}
