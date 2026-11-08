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
    <div className="flex items-center gap-2.5 rounded-lg border border-line bg-paper p-2">
      <Avatar name={name} />
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold text-ink">{name}</p>
        <p className="truncate text-xs text-ink-soft">{profile.email}</p>
      </div>
    </div>
  );
}
