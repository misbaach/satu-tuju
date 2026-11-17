import { Suspense } from "react";
import { signOutAction } from "@/app/(dashboard)/actions";
import { uiSans } from "@/components/app/ui-font";
import {
  AccountMenu,
  CustomerShell,
} from "@/components/customer/customer-shell";
import { getCurrentProfile } from "@/composition/auth";
import { getConsultationChatUrl } from "@/composition/catalog";

/** The signed-in customer, streamed behind its own boundary (reads the session). */
async function Account() {
  const profile = await getCurrentProfile();
  if (!profile) return null;
  return (
    <AccountMenu
      name={profile.fullName || profile.email}
      email={profile.email}
      signOut={signOutAction}
    />
  );
}

/** Customer area: order, pay, follow the invitation, and send it to the guests. */
export default function CustomerLayout({ children }: LayoutProps<"/">) {
  return (
    <div className={uiSans.variable}>
      <CustomerShell
        chatUrl={getConsultationChatUrl()}
        account={
          <Suspense
            fallback={<span className="block size-11 rounded-full bg-muted" />}
          >
            <Account />
          </Suspense>
        }
      >
        {children}
      </CustomerShell>
    </div>
  );
}
