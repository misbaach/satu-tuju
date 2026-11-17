import { Avatar } from "@/components/app/avatar";
import { getCurrentProfile } from "@/composition/auth";

/** Who is signed in, shown in the app shells so shared devices are not ambiguous. */
export async function AccountBadge() {
  const profile = await getCurrentProfile();
  if (!profile) {
    return null;
  }
  const name = profile.fullName || profile.email;
  return (
    <div className="flex min-w-0 items-center gap-3">
      <Avatar name={name} size="lg" />
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold text-ink">{name}</p>
        <p className="truncate text-xs text-ink-soft">{profile.email}</p>
      </div>
    </div>
  );
}
