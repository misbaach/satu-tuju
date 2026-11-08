/** Placeholders replaced per guest when the invitation is shared. */
export const NAME_PLACEHOLDER = "[nama]";
export const LINK_PLACEHOLDER = "[link-undangan]";
export const MAX_SHARE_MESSAGE_LENGTH = 1000;

/** The guest's link: {{link_undangan}}, or the older [link-undangan]. */
export function hasInvitationLink(message: string): boolean {
  return (
    message.includes(LINK_PLACEHOLDER) ||
    /\{\{\s*link_undangan\s*\}\}/.test(message)
  );
}
