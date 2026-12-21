export function namesByLength(names) {
  const grouped = []
  for (const name of names) {
    grouped[name.length] ??= []
    grouped[name.length].push(name)
  }
  return grouped
}

export function isNamed(grouped, name) {
  const candidates = grouped[name?.length]
  if (candidates === undefined) {
    return false
  }
  for (const candidate of candidates) {
    if (candidate === name) {
      return true
    }
  }
  return false
}
