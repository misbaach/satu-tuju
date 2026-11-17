import { execSync } from "node:child_process";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { invitationBriefSchema } from "@/domain/invitation/brief";
import { EMPTY_BRIEF } from "@/domain/invitation/brief-limits";
import { MUSIC_BUCKET } from "@/domain/invitation/music";
import { uniqueSuffix } from "./helpers";

/**
 * Test data for the end-to-end specs. The seed is empty on purpose (no demo accounts or
 * invitations), so each spec file makes its own admin, customer and invitations, through
 * the same database functions the app uses, and removes them again afterwards.
 */

export interface Account {
  readonly id: string;
  readonly email: string;
  readonly password: string;
}

export interface Invitation {
  readonly id: string;
  readonly orderId: string;
  readonly slug: string;
}

export type PackageCode = "basic" | "pro";

export interface World {
  readonly admin: Account;
  readonly customer: Account;
  readonly invitations: Readonly<Record<PackageCode, Invitation>>;
  /** The song files stored for an invitation (bucket `invitation-audio`). */
  readonly musicFiles: (invitationId: string) => Promise<readonly string[]>;
  /** Deletes everything this world made. */
  readonly cleanup: () => Promise<void>;
}

const PASSWORD = "E2e-Rahasia-123";

/** The local stack's URL and service key: from the environment, else `supabase status`. */
function stack(): { url: string; serviceKey: string; publishableKey: string } {
  const fromEnv = {
    url: process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL,
    serviceKey: process.env.SUPABASE_SERVICE_ROLE_KEY,
    publishableKey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  };
  if (fromEnv.url && fromEnv.serviceKey && fromEnv.publishableKey) {
    return {
      url: fromEnv.url,
      serviceKey: fromEnv.serviceKey,
      publishableKey: fromEnv.publishableKey,
    };
  }
  const status = Object.fromEntries(
    execSync("pnpm exec supabase status -o env", { encoding: "utf8" })
      .split(/\r?\n/)
      .flatMap((line) => {
        const match = line.match(/^([A-Z_]+)="?([^"]*)"?$/);
        return match ? [[match[1], match[2]]] : [];
      }),
  );
  return {
    url: status.API_URL ?? "",
    serviceKey: status.SERVICE_ROLE_KEY ?? "",
    publishableKey: status.PUBLISHABLE_KEY ?? status.ANON_KEY ?? "",
  };
}

/** Supabase answers with either data or an error; this keeps the data or throws. */
function check<T>(
  result: { data: T; error: null } | { error: { message: string } },
  what: string,
): T {
  if (result.error !== null) {
    throw new Error(`${what}: ${result.error.message}`);
  }
  return result.data;
}

async function createAccount(
  service: SupabaseClient,
  label: string,
  fullName: string,
): Promise<Account> {
  const email = `${label}-${uniqueSuffix()}@e2e.test`;
  const created = check(
    await service.auth.admin.createUser({
      email,
      password: PASSWORD,
      email_confirm: true,
      user_metadata: { full_name: fullName },
    }),
    `membuat akun ${label}`,
  );
  return { id: created.user.id, email, password: PASSWORD };
}

/** The main event a few days ahead, so reminders can be due. */
function eventDate(daysAhead: number): string {
  return new Date(Date.now() + daysAhead * 86_400_000)
    .toISOString()
    .slice(0, 10);
}

function briefFor(groom: string, bride: string) {
  return invitationBriefSchema.parse({
    ...EMPTY_BRIEF,
    groom: { ...EMPTY_BRIEF.groom, nickname: groom, fullName: `${groom} E2E` },
    bride: { ...EMPTY_BRIEF.bride, nickname: bride, fullName: `${bride} E2E` },
    events: [
      {
        ...EMPTY_BRIEF.events[0],
        title: "Resepsi",
        main: true,
        date: eventDate(3),
        startTime: "10:00",
        endTime: "13:00",
        venue: "Gedung Uji",
      },
    ],
  });
}

/**
 * A paid order with its invitation, made as the admin would: create_order, then
 * set_order_status "paid" (which creates the invitation). Then the Safir theme is placed
 * and published, like "Publikasikan" in the editor, with the couple's data filled in.
 */
async function publishedInvitation(
  admin: SupabaseClient,
  customerId: string,
  code: PackageCode,
  layout: unknown,
): Promise<Invitation> {
  const pkg = check(
    await admin
      .from("packages")
      .select("id, price_idr, blast_quota")
      .eq("code", code)
      .single(),
    `paket ${code}`,
  );
  const orderId = check(
    await admin.rpc("create_order", {
      p_customer_id: customerId,
      p_package_id: pkg.id,
      p_total_blast_quota: pkg.blast_quota,
      p_total_price_idr: pkg.price_idr,
      p_addons: [],
    }),
    "membuat pesanan",
  );
  check(
    await admin.rpc("set_order_status", {
      p_order_id: orderId,
      p_status: "paid",
    }),
    "verifikasi pembayaran",
  );
  const slug = `e2e-${code}-${uniqueSuffix()}`;
  const invitation = check(
    await admin
      .from("invitations")
      .update({
        slug,
        draft_layout: layout,
        published_layout: layout,
        published_at: new Date().toISOString(),
        status: "active",
      })
      .eq("order_id", orderId)
      .select("id")
      .single(),
    "menayangkan undangan",
  );
  // "Data undangan", as the team saves it.
  check(
    await admin.rpc("save_invitation_brief", {
      p_invitation_id: invitation.id,
      p_brief: briefFor("Raka", "Sinta"),
    }),
    "menyimpan data undangan",
  );
  return { id: invitation.id, orderId, slug };
}

/** Removes the accounts and everything they own (invitations, orders, guests…). */
async function removeAccounts(
  service: SupabaseClient,
  accounts: readonly Account[],
): Promise<void> {
  const ownerIds = accounts.map((account) => account.id);
  const invitations = check(
    await service.from("invitations").select("id").in("owner_id", ownerIds),
    "mencari undangan",
  );
  const ids = invitations.map((row) => row.id);
  for (const table of [
    "scheduled_messages",
    "blast_logs",
    "guest_wishes",
    "guests",
    "guest_groups",
    "message_templates",
  ]) {
    check(
      await service.from(table).delete().in("invitation_id", ids),
      `menghapus ${table}`,
    );
  }
  // Songs a failed test may have left behind.
  for (const id of ids) {
    // Storage types its list loosely: no folder yet reads as no songs.
    const songs =
      check(
        await service.storage.from(MUSIC_BUCKET).list(id),
        "mencari lagu",
      ) ?? [];
    if (songs.length === 0) continue;
    check(
      await service.storage
        .from(MUSIC_BUCKET)
        .remove(songs.map((song) => `${id}/${song.name}`)),
      "menghapus lagu",
    );
  }
  check(
    await service.from("invitations").delete().in("id", ids),
    "menghapus undangan",
  );
  check(
    await service.from("orders").delete().in("customer_id", ownerIds),
    "menghapus pesanan",
  );
  for (const account of accounts) {
    check(
      await service.auth.admin.deleteUser(account.id),
      `menghapus akun ${account.email}`,
    );
  }
}

/** Admin, customer, and one published Basic and Pro invitation for that customer. */
export async function createWorld(): Promise<World> {
  const { url, serviceKey, publishableKey } = stack();
  const service = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const made: Account[] = [];
  const cleanup = () => removeAccounts(service, made);
  const musicFiles = async (invitationId: string) =>
    (
      check(
        await service.storage.from(MUSIC_BUCKET).list(invitationId),
        "mencari lagu",
      ) ?? []
    ).map((file) => file.name);
  try {
    const admin = await createAccount(service, "admin", "Admin E2E");
    made.push(admin);
    const customer = await createAccount(service, "customer", "Customer E2E");
    made.push(customer);
    check(
      await service
        .from("profiles")
        .update({ role: "admin" })
        .eq("id", admin.id),
      "menjadikan admin",
    );

    // Signed in as the admin, so every write passes the same rules as in the app.
    const asAdmin = createClient(url, publishableKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    check(
      await asAdmin.auth.signInWithPassword({
        email: admin.email,
        password: admin.password,
      }),
      "masuk sebagai admin",
    );
    const theme = check(
      await asAdmin
        .from("library_items")
        .select("layout_template")
        .eq("kind", "theme")
        .eq("code", "safir")
        .single(),
      "tema Safir",
    );
    const invitations = {
      basic: await publishedInvitation(
        asAdmin,
        customer.id,
        "basic",
        theme.layout_template,
      ),
      pro: await publishedInvitation(
        asAdmin,
        customer.id,
        "pro",
        theme.layout_template,
      ),
    };
    return { admin, customer, invitations, musicFiles, cleanup };
  } catch (error) {
    await cleanup();
    throw error;
  }
}
