import { describe, expect, it, vi } from "vitest";
import { ForbiddenError, type Profile } from "@/domain/account/profile";
import type {
  LibraryAdminRepository,
  LibraryItemRecord,
} from "./library-admin-ports";
import { LibraryAdminService } from "./library-admin-service";

const admin: Profile = {
  id: "admin",
  email: "a@example.com",
  fullName: "A",
  role: "admin",
};
const customer: Profile = { ...admin, id: "c", role: "customer" };

const coverRow: LibraryItemRecord = {
  id: "row-cover",
  kind: "component",
  code: "cover",
  name: "Sampul",
  defaultProps: { title: "Nama & Nama" },
  propsSchema: { fields: { title: { type: "text", label: "Nama" } } },
  layoutTemplate: null,
  isAdvancedMedia: false,
  availableToCustomers: true,
  sortOrder: 1,
  isActive: true,
  schemaVersion: 3,
  updatedAt: "2026-10-28T00:00:00Z",
};

const componentInput = {
  code: "cover",
  name: "Sampul Elegan",
  sortOrder: "2",
  isActive: true,
  availableToCustomers: true,
  isAdvancedMedia: false,
  defaultProps: '{ "title": "Andi & Ani" }',
  propsSchema: '{ "fields": { "title": { "type": "text", "label": "Nama" } } }',
  layoutTemplate: "",
};

const themeInput = {
  ...componentInput,
  code: "rustic",
  name: "Rustic",
  layoutTemplate:
    '{ "content": [{ "type": "cover", "props": { "id": "c", "title": "A & B" } }] }',
};

function setup(rows: LibraryItemRecord[] = [coverRow]) {
  const repository: LibraryAdminRepository = {
    list: async (kind) => rows.filter((row) => row.kind === kind),
    findById: async (id) => rows.find((row) => row.id === id) ?? null,
    insert: vi.fn(async (_kind, fields) =>
      fields.code === "klasik" ? ("code_taken" as const) : { id: "new-row" },
    ),
    update: vi.fn(async () => "updated" as const),
    deleteTheme: vi.fn(async () => true),
  };
  return { repository, service: new LibraryAdminService(repository) };
}

describe("LibraryAdminService.list", () => {
  it("flags rows the renderer cannot use", async () => {
    const { service } = setup([
      coverRow,
      { ...coverRow, id: "x", code: "hologram" },
      {
        ...coverRow,
        id: "y",
        propsSchema: { fields: { a: { type: "bogus" } } },
      },
    ]);
    const items = await service.list(admin, "component");
    expect(items.map((item) => item.problem)).toEqual([
      null,
      "unknown_code",
      "invalid_props_schema",
    ]);
  });

  it("is admin-only", async () => {
    const { service } = setup();
    await expect(service.list(customer, "component")).rejects.toThrow(
      ForbiddenError,
    );
  });
});

describe("LibraryAdminService.save", () => {
  it("adds a component variant", async () => {
    const { service, repository } = setup();
    expect(
      await service.save(admin, "component", null, componentInput),
    ).toEqual({
      kind: "saved",
      id: "new-row",
      deactivated: false,
    });
    expect(repository.insert).toHaveBeenCalledWith(
      "component",
      expect.objectContaining({
        code: "cover",
        defaultProps: { title: "Andi & Ani" },
        layoutTemplate: null,
        sortOrder: 2,
        schemaVersion: 1,
      }),
    );
  });

  it("keeps an unknown component code but never active", async () => {
    const { service, repository } = setup();
    const outcome = await service.save(admin, "component", null, {
      ...componentInput,
      code: "video-baru",
    });
    expect(outcome).toEqual({
      kind: "saved",
      id: "new-row",
      deactivated: true,
    });
    expect(repository.insert).toHaveBeenCalledWith(
      "component",
      expect.objectContaining({ isActive: false }),
    );
  });

  it("reports broken JSON and field definitions on the right field", async () => {
    const { service } = setup();
    const broken = await service.save(admin, "component", null, {
      ...componentInput,
      defaultProps: "{ title: ",
    });
    expect(broken).toHaveProperty(
      "fieldErrors.defaultProps",
      expect.stringContaining("JSON tidak valid"),
    );

    const badSchema = await service.save(admin, "component", null, {
      ...componentInput,
      propsSchema: '{ "fields": { "x": { "type": "warna-warni" } } }',
    });
    expect(badSchema).toHaveProperty("fieldErrors.propsSchema");
  });

  it("bumps the schema version only when the editable fields change", async () => {
    const { service, repository } = setup();
    await service.save(admin, "component", coverRow.id, {
      ...componentInput,
      propsSchema: JSON.stringify(coverRow.propsSchema),
    });
    expect(repository.update).toHaveBeenLastCalledWith(
      coverRow.id,
      expect.objectContaining({ schemaVersion: 3 }),
    );

    await service.save(admin, "component", coverRow.id, {
      ...componentInput,
      propsSchema:
        '{ "fields": { "title": { "type": "textarea", "label": "Nama" } } }',
    });
    expect(repository.update).toHaveBeenLastCalledWith(
      coverRow.id,
      expect.objectContaining({ schemaVersion: 4 }),
    );
  });

  it("validates theme codes and templates", async () => {
    const { service } = setup();
    expect(await service.save(admin, "theme", null, themeInput)).toEqual({
      kind: "saved",
      id: "new-row",
      deactivated: false,
    });
    expect(
      await service.save(admin, "theme", null, {
        ...themeInput,
        code: "klasik",
      }),
    ).toEqual({
      kind: "invalid",
      fieldErrors: { code: "Kode tema ini sudah dipakai." },
    });
    expect(
      await service.save(admin, "theme", null, {
        ...themeInput,
        layoutTemplate: "[]",
      }),
    ).toHaveProperty("fieldErrors.layoutTemplate");
  });

  it("does not edit a row of another kind", async () => {
    const { service } = setup();
    expect(await service.save(admin, "theme", coverRow.id, themeInput)).toEqual(
      {
        kind: "not_found",
      },
    );
  });
});

describe("LibraryAdminService.saveLayoutAsTheme", () => {
  it("creates a hidden theme from an invitation layout, with plain renderer codes", async () => {
    const { service, repository } = setup();
    const outcome = await service.saveLayoutAsTheme(admin, "Elegan Emas", {
      content: [{ type: "cover~row-2", props: { id: "c", title: "A & B" } }],
    });
    expect(outcome).toEqual({ kind: "created", code: "elegan-emas" });
    expect(repository.insert).toHaveBeenCalledWith(
      "theme",
      expect.objectContaining({
        code: "elegan-emas",
        availableToCustomers: false,
        layoutTemplate: {
          content: [{ type: "cover", props: { id: "c", title: "A & B" } }],
        },
      }),
    );
  });

  it("refuses empty layouts and taken codes", async () => {
    const { service } = setup();
    expect(
      (await service.saveLayoutAsTheme(admin, "Kosong", { content: [] })).kind,
    ).toBe("rejected");
    expect(
      await service.saveLayoutAsTheme(admin, "Klasik", {
        content: [{ type: "cover", props: { id: "c", title: "A" } }],
      }),
    ).toEqual({ kind: "rejected", message: "Kode tema ini sudah dipakai." });
  });
});
