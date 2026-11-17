/** Puts `token` where the cursor is in a textarea, and says where the cursor goes next. */
export function insertAtCursor(
  field: HTMLTextAreaElement | null,
  current: string,
  token: string,
): { readonly text: string; readonly cursor: number } {
  const start = field?.selectionStart ?? current.length;
  const end = field?.selectionEnd ?? current.length;
  return {
    text: current.slice(0, start) + token + current.slice(end),
    cursor: start + token.length,
  };
}
