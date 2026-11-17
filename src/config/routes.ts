export const ROUTES = {
  home: "/",
  gallery: "/contoh",
  packages: "/paket",
  signIn: "/masuk",
  signUp: "/daftar",
  forgotPassword: "/masuk/lupa-password",
  resetPassword: "/masuk/reset-password",
  privacy: "/privasi",
  terms: "/syarat",
  authCallback: "/auth/callback",
  dashboard: "/dashboard",
  customer: "/akun",
  admin: "/admin",
  adminOrders: "/admin/pesanan",
  adminInvitations: "/admin/undangan",
  adminNewOrder: "/admin/pesanan/baru",
  adminLibrary: "/admin/perpustakaan",
  adminSearch: "/admin/cari",
} as const;

/** Where sign-in sends the user afterwards, e.g. /masuk?lanjut=/akun. */
export const RETURN_TO_PARAM = "lanjut";

/** Only paths inside this app; anything else (other sites, "//host") is ignored. */
export function safeReturnPath(raw: string | null | undefined): string | null {
  if (
    !raw ||
    !raw.startsWith("/") ||
    raw.startsWith("//") ||
    raw.includes("\\")
  ) {
    return null;
  }
  return raw;
}

export function signInPath(returnTo?: string): string {
  return returnTo
    ? `${ROUTES.signIn}?${RETURN_TO_PARAM}=${encodeURIComponent(returnTo)}`
    : ROUTES.signIn;
}

export function signUpPath(returnTo?: string): string {
  return returnTo
    ? `${ROUTES.signUp}?${RETURN_TO_PARAM}=${encodeURIComponent(returnTo)}`
    : ROUTES.signUp;
}

/** Package comparison inside the customer area (signed-in header). */
export const customerPackagesPath = `${ROUTES.customer}/paket`;

/** "Riwayat Pesanan" for the customer; admins are sent to the console. */
export function customerOrderPath(orderId: string): string {
  return `${ROUTES.customer}/pesanan/${encodeURIComponent(orderId)}`;
}

/** Printable receipt of a paid order ("Kuitansi"). */
export function customerReceiptPath(orderId: string): string {
  return `${customerOrderPath(orderId)}/kuitansi`;
}

/** Review one package before the order is created; `packageCode` preselects it. */
export function customerNewOrderPath(packageCode?: string): string {
  const path = `${ROUTES.customer}/pesanan/baru`;
  return packageCode
    ? `${path}?${PACKAGE_CODE_PARAM}=${encodeURIComponent(packageCode)}`
    : path;
}

/** Query param for the package being reviewed on the new-order page. */
export const PACKAGE_CODE_PARAM = "paket";

/** The customer's workspace for one invitation, by its link name: /akun/undangan/opie-rena. */
export function customerInvitationPath(slug: string): string {
  return `${ROUTES.customer}/undangan/${encodeURIComponent(slug)}`;
}

export function customerGuestBookPath(slug: string): string {
  return `${customerInvitationPath(slug)}/tamu`;
}

/** "RSVP & ucapan": who answered, and the wishes. */
export function customerResponsesPath(slug: string): string {
  return `${customerInvitationPath(slug)}/rsvp`;
}

/** Guest list of one invitation (team only). */
export function guestListPath(invitationId: string): string {
  return `${ROUTES.dashboard}/undangan/${encodeURIComponent(invitationId)}/tamu`;
}

/** "Grup Tamu": the invitation's guest groups. */
export function guestGroupsPath(invitationId: string): string {
  return `${guestListPath(invitationId)}/grup`;
}

export function guestGroupPath(invitationId: string, groupId: string): string {
  return `${guestGroupsPath(invitationId)}/${encodeURIComponent(groupId)}`;
}

/** "Template WhatsApp": the invitation's message templates. */
export function messageTemplatesPath(invitationId: string): string {
  return `${guestListPath(invitationId)}/template`;
}

/** "Atur Jadwal": reminders, or thank-you messages (`terima-kasih`). */
export function messageSchedulePath(
  invitationId: string,
  kind: "reminder" | "thank_you" = "reminder",
): string {
  const path = `${guestListPath(invitationId)}/jadwal`;
  return kind === "thank_you" ? `${path}?jenis=terima-kasih` : path;
}

/** "Ekspor": the guest list as a spreadsheet, optionally one group. */
export function guestExportPath(
  invitationId: string,
  groupName?: string,
): string {
  const path = `${guestListPath(invitationId)}/ekspor`;
  return groupName ? `${path}?grup=${encodeURIComponent(groupName)}` : path;
}

/** "Bagikan": message template and per-guest WhatsApp links (team only). */
export function sharePath(invitationId: string): string {
  return `${ROUTES.dashboard}/undangan/${encodeURIComponent(invitationId)}/bagikan`;
}

/** Invitation editor (team only); `chooseTheme` opens the theme picker instead. */
export function editorPath(
  invitationId: string,
  options: { readonly chooseTheme?: boolean } = {},
): string {
  const path = `${ROUTES.dashboard}/undangan/${encodeURIComponent(invitationId)}/editor`;
  return options.chooseTheme ? `${path}?tema=pilih` : path;
}

/** Query value for the library kind tab / new-item form: "component" or "theme". */
export const LIBRARY_KIND_PARAM = "jenis";

export function adminLibraryPath(kind: "component" | "theme"): string {
  return `${ROUTES.adminLibrary}?${LIBRARY_KIND_PARAM}=${kind}`;
}

export function adminNewLibraryItemPath(kind: "component" | "theme"): string {
  return `${ROUTES.adminLibrary}/baru?${LIBRARY_KIND_PARAM}=${kind}`;
}

export function adminLibraryItemPath(itemId: string): string {
  return `${ROUTES.adminLibrary}/${encodeURIComponent(itemId)}`;
}

export function adminOrderPath(orderId: string): string {
  return `${ROUTES.adminOrders}/${encodeURIComponent(orderId)}`;
}

/** The order's transfer proof (redirects to a short-lived signed link). */
export function adminOrderProofPath(orderId: string): string {
  return `${adminOrderPath(orderId)}/bukti`;
}

export function adminInvitationPath(invitationId: string): string {
  return `${ROUTES.adminInvitations}/${encodeURIComponent(invitationId)}`;
}

/** Query param used by "Coba Nama Tamu" on theme previews. */
export const PREVIEW_GUEST_NAME_PARAM = "nama";

/** Theme previews: `?motion=full` shows the Full Motion version. */
export const PREVIEW_MOTION_PARAM = "motion";

export function themePreviewPath(
  themeCode: string,
  options: { readonly fullMotion?: boolean; readonly guestName?: string } = {},
): string {
  const params = new URLSearchParams();
  if (options.fullMotion) params.set(PREVIEW_MOTION_PARAM, "full");
  if (options.guestName)
    params.set(PREVIEW_GUEST_NAME_PARAM, options.guestName);
  const query = params.toString();
  return `${ROUTES.gallery}/${encodeURIComponent(themeCode)}${query ? `?${query}` : ""}`;
}

/** Paths that require a signed-in user (checked optimistically in src/proxy.ts). */
export const PROTECTED_PREFIXES: readonly string[] = [
  ROUTES.dashboard,
  ROUTES.customer,
  ROUTES.admin,
];
