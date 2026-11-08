import { SubmitButton } from "@/components/ui/submit-button";
import { isGoogleSignInEnabled } from "@/composition/auth";
import { signInWithGoogleAction } from "./actions";

export function GoogleSignIn() {
  if (!isGoogleSignInEnabled) {
    return null;
  }
  return (
    <>
      <div className="flex items-center gap-3 text-sm text-ink-soft">
        <span className="h-px flex-1 bg-line" />
        atau
        <span className="h-px flex-1 bg-line" />
      </div>
      <form action={signInWithGoogleAction}>
        <SubmitButton variant="secondary" pendingLabel="Mengalihkan…">
          Lanjutkan dengan Google
        </SubmitButton>
      </form>
    </>
  );
}
