export const unicodeEscape = String.raw`\u`

const mentions = new Map()
let scanned = null

export function sourceMentions(sourceCode, needle) {
  const text = sourceCode.text
  if (text !== scanned) {
    scanned = text
    mentions.clear()
  }
  let mentioned = mentions.get(needle)
  if (mentioned === undefined) {
    mentioned = text.includes(needle)
    mentions.set(needle, mentioned)
  }
  return mentioned
}

function followers(characters) {
  const allowed = new Uint8Array(127)
  for (const character of characters) {
    allowed[character.codePointAt(0)] = 1
  }
  return allowed
}

export const assignmentFollowers = followers("=/")
export const callFollowers = followers("(<?!)/as")
export const writeFollowers = followers("=+-*/%&|^<>?,]})!oia")

function isIdentifierPart(code) {
  return (
    (code >= 97 && code <= 122) ||
    (code >= 65 && code <= 90) ||
    (code >= 48 && code <= 57) ||
    code === 95 ||
    code === 36
  )
}

export function mentionsWord(text, word) {
  for (
    let at = text.indexOf(word);
    at !== -1;
    at = text.indexOf(word, at + 1)
  ) {
    if (
      !isIdentifierPart(text.charCodeAt(at - 1)) &&
      !isIdentifierPart(text.charCodeAt(at + word.length))
    ) {
      return true
    }
  }
  return false
}

function isCandidate(text, at, end, allowed) {
  let before = at - 1
  let code = text.charCodeAt(before)
  if (isIdentifierPart(code)) {
    return false
  }
  while (code <= 32) {
    if (code === 10 || code === 13) {
      return true
    }
    before -= 1
    code = text.charCodeAt(before)
  }
  if (code === 43 || code === 45 || code === 47 || code > 126) {
    return true
  }
  let after = end
  code = text.charCodeAt(after)
  while (code <= 32) {
    after += 1
    code = text.charCodeAt(after)
  }
  if (code === 61) {
    const next = text.charCodeAt(after + 1)
    return allowed[61] === 1 && next !== 61 && next !== 62
  }
  return code > 126 || allowed[code] === 1
}

export function mentionedIdentifiers(sourceCode, name, allowed) {
  if (sourceMentions(sourceCode, unicodeEscape)) {
    return null
  }
  const text = sourceCode.text
  const found = []
  let lookups = 0
  for (
    let at = text.indexOf(name);
    at !== -1;
    at = text.indexOf(name, at + 1)
  ) {
    if (!isCandidate(text, at, at + name.length, allowed)) {
      continue
    }
    lookups += 1
    if (lookups > 256) {
      return null
    }
    const node = sourceCode.getNodeByRangeIndex(at)
    if (
      node !== null &&
      node.type === "Identifier" &&
      node.start === at &&
      node.name === name
    ) {
      found.push(node)
    }
  }
  return found
}
