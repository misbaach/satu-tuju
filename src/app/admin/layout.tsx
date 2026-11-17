import { AdminFrame } from "@/app/_shared/admin-frame";

/**
 * Admin console frame. Static chrome only; every admin page checks the role itself via
 * requireAdmin(). The team's invitation workspace pages reuse the same chrome through
 * AdminFrame so the team never sees the customer header while working.
 */
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return <AdminFrame>{children}</AdminFrame>;
}
