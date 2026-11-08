"use client";

import { useSearchParams } from "next/navigation";
import { FormAlert } from "@/components/ui/form-alert";
import {
  SIGN_IN_FLOW_ERROR,
  SIGN_IN_FLOW_ERROR_MESSAGE,
} from "./auth-messages";

/** Shows why the user was sent back from the OAuth / email-confirmation callback. */
export function SignInFlowError() {
  const searchParams = useSearchParams();
  if (searchParams.get("error") !== SIGN_IN_FLOW_ERROR) {
    return null;
  }
  return <FormAlert tone="error">{SIGN_IN_FLOW_ERROR_MESSAGE}</FormAlert>;
}
