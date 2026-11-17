import { redirect } from "next/navigation";
import { ROUTES } from "@/config/routes";

/** The invitations and the payment history now live together on "Undangan saya". */
export default function RedirectToHome(): never {
  redirect(ROUTES.customer);
}
