// Maps a keydown event to a clay colour name left to right.
// Leaves typing, open dialogs, IME composition, key repeats and tab-switching chords alone.
export function colorFromKey(e, names) {
  if (e.metaKey || e.ctrlKey || e.altKey || e.repeat || e.isComposing) return null;
  if (e.target?.isContentEditable || e.target?.closest?.('input, textarea, select, dialog, [contenteditable]:not([contenteditable="false"])')) return null;
  return /^[1-9]$/.test(e.key) ? (names[Number(e.key) - 1] ?? null) : null;
}
