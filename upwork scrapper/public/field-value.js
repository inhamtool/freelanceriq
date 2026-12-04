export function isMissingText(value) {
  return typeof value==='string' && /^(?:unknown|n\/a|not available|not available in source|null|undefined)?$/i.test(value.trim());
}
