import { redirect } from "next/navigation";
import { requireCustomer } from "@/composition/auth";
import { getProductionService } from "@/composition/production";
import { customerInvitationPath, ROUTES } from "@/config/routes";

const INVITATION_ID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * The page's link name was not found. Older links used the invitation id: those open the
 * same page under its name now. Otherwise the name changed (the team named the link after
 * the couple) or the invitation is not theirs: back to "Undangan saya".
 */
export async function redirectUnknownInvitation(
  param: string,
  suffix = "",
): Promise<never> {
  if (INVITATION_ID.test(param)) {
    const customer = await requireCustomer();
    const production = await getProductionService("render");
    const invitation = await production.get(customer, param);
    if (invitation) {
      redirect(`${customerInvitationPath(invitation.slug)}${suffix}`);
    }
  }
  redirect(ROUTES.customer);
}
