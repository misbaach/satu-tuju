import { describe, expect, it } from "vitest";
import type { Profile } from "@/domain/account/profile";
import {
  type InvitationMusicRepository,
  InvitationMusicService,
  type MusicStorage,
} from "./invitation-music-service";

const admin: Profile = {
  id: "admin",
  email: "admin@example.com",
  fullName: "Admin",
  role: "admin",
};
const customer: Profile = { ...admin, id: "customer", role: "customer" };

const INVITATION_ID = "11111111-1111-4111-8111-111111111111";
const SONG = `invitation-audio/${INVITATION_ID}/lagu-baru.mp3`;

/** Records the calls in order, so the tests can check what happens first. */
function setup() {
  const calls: string[] = [];
  const storage: MusicStorage = {
    createUploadTarget: async (invitationId) => ({
      path: `invitation-audio/${invitationId}/x.mp3`,
      uploadUrl: "https://upload",
    }),
    removeUnusedFiles: async (invitationId, keepPath) => {
      calls.push(`clean ${invitationId} keep=${keepPath}`);
    },
  };
  const invitations: InvitationMusicRepository = {
    setMusic: async (invitationId, path) => {
      calls.push(`set ${invitationId} ${path}`);
    },
  };
  return { calls, service: new InvitationMusicService(storage, invitations) };
}

describe("InvitationMusicService", () => {
  it("removing the song also deletes its files", async () => {
    const { calls, service } = setup();
    await service.remove(admin, INVITATION_ID);
    expect(calls).toEqual([
      `set ${INVITATION_ID} null`,
      `clean ${INVITATION_ID} keep=null`,
    ]);
  });

  it("a new song replaces the old file, keeping only the new one", async () => {
    const { calls, service } = setup();
    expect(await service.attach(admin, INVITATION_ID, SONG)).toBe(true);
    expect(calls).toEqual([
      `set ${INVITATION_ID} ${SONG}`,
      `clean ${INVITATION_ID} keep=${SONG}`,
    ]);
  });

  it("a path from another invitation changes nothing and deletes nothing", async () => {
    const { calls, service } = setup();
    const other = "invitation-audio/22222222-2222-4222-8222-222222222222/a.mp3";
    expect(await service.attach(admin, INVITATION_ID, other)).toBe(false);
    expect(calls).toEqual([]);
  });

  it("only admins remove songs", async () => {
    const { calls, service } = setup();
    await expect(service.remove(customer, INVITATION_ID)).rejects.toThrow();
    expect(calls).toEqual([]);
  });
});
