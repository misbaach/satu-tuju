import { describe, expect, it, vi } from "vitest";
import type { ProfileRepository } from "@/application/account/profile-repository";
import { ForbiddenError, type Profile } from "@/domain/account/profile";
import type {
  OrderablePackageOption,
  OrderablePackageRepository,
  OrderRepository,
  OrderView,
} from "./order-repository";
import { OrderService } from "./order-service";

const admin: Profile = {
  id: "admin-1",
  email: "admin@contoh.local",
  fullName: "Admin",
  role: "admin",
};
const customer: Profile = {
  id: "cust-1",
  email: "andi@example.com",
  fullName: "Andi",
  role: "customer",
};

const PREMIUM_ID = "6f1c2e7a-1d2b-4c3d-9e8f-0a1b2c3d4e5f";
const BASIC_ID = "7a2d3f8b-2e3c-4d4e-8f9a-1b2c3d4e5f60";

const packages: OrderablePackageOption[] = [
  {
    id: PREMIUM_ID,
    code: "premium",
    name: "Premium",
    linkMode: "per_guest",
    blastQuota: 200,
    priceIdr: 349_000,
    selfCheckout: true,
  },
  {
    id: BASIC_ID,
    code: "basic",
    name: "Basic",
    linkMode: "public",
    blastQuota: 0,
    priceIdr: 99_000,
    selfCheckout: true,
  },
];

const order: OrderView = {
  id: "order-1",
  status: "awaiting_payment",
  createdAt: "2026-10-27T00:00:00Z",
  verifiedAt: null,
  customer: { id: customer.id, email: customer.email, fullName: "Andi" },
  package: { code: "premium", name: "Premium", priceIdr: 349_000 },
  totalBlastQuota: 200,
  totalPriceIdr: 349_000,
  uniqueCode: null,
  themeCode: null,
  payment: null,
  addons: [],
  invitation: null,
};

function setup() {
  const orders: OrderRepository = {
    create: vi.fn(async () => "new-order"),
    findById: vi.fn(async (id: string) => (id === order.id ? order : null)),
    list: vi.fn(async () => ({ orders: [order], total: 1 })),
    listOwnSummaries: vi.fn(async () => ({
      orders: [
        {
          id: order.id,
          status: order.status,
          createdAt: order.createdAt,
          totalPriceIdr: order.totalPriceIdr,
          packageName: order.package.name,
          invitationId: null,
          invitation: null,
        },
      ],
      total: 1,
    })),
    overview: vi.fn(async () => ({
      ordersThisMonth: 3,
      revenueThisMonthIdr: 698_127,
      publishedInvitations: 2,
      customers: 5,
      orderCounts: {
        awaiting_payment: 1,
        awaiting_verification: 0,
        paid: 0,
        in_progress: 0,
        completed: 0,
      },
      productionCounts: {
        awaiting_brief: 0,
        in_production: 1,
        awaiting_approval: 0,
        revision_requested: 0,
        approved: 1,
      },
    })),
    countByStatus: vi.fn(async () => ({
      awaiting_payment: 1,
      awaiting_verification: 0,
      paid: 0,
      in_progress: 0,
      completed: 0,
    })),
    setStatus: vi.fn(async () => undefined),
  };
  const packageRepository: OrderablePackageRepository = {
    listActive: async () => packages,
    findActiveById: async (id) => packages.find((pkg) => pkg.id === id) ?? null,
  };
  const profiles: ProfileRepository = {
    findById: async () => null,
    findByEmail: async (email) =>
      [admin, customer].find((profile) => profile.email === email) ?? null,
  };
  return {
    orders,
    service: new OrderService(orders, packageRepository, profiles),
  };
}

const validInput = {
  customerEmail: " Andi@Example.com ",
  packageId: PREMIUM_ID,
  blastAddonAmount: "100",
  blastAddonPriceIdr: "75000",
  includeCustomization: true,
  customizationNotes: "Warna emas",
  customizationPriceIdr: "50000",
};

describe("OrderService.createOrder", () => {
  it("records the order with computed totals for the customer", async () => {
    const { service, orders } = setup();

    expect(await service.createOrder(admin, validInput)).toEqual({
      kind: "created",
      orderId: "new-order",
    });
    expect(orders.create).toHaveBeenCalledWith(customer.id, {
      packageId: PREMIUM_ID,
      totalBlastQuota: 300,
      totalPriceIdr: 474_000,
      addons: [
        { type: "blast_quota", blastAmount: 100, priceIdr: 75_000 },
        { type: "customization", notes: "Warna emas", priceIdr: 50_000 },
      ],
    });
  });

  it("only admins may record orders", async () => {
    const { service } = setup();
    await expect(service.createOrder(customer, validInput)).rejects.toThrow(
      ForbiddenError,
    );
  });

  it("asks for the customer to register first", async () => {
    const { service, orders } = setup();
    const outcome = await service.createOrder(admin, {
      ...validInput,
      customerEmail: "belum@daftar.com",
    });

    expect(outcome.kind).toBe("invalid");
    expect(outcome).toHaveProperty(
      "fieldErrors.customerEmail",
      expect.stringContaining("belum terdaftar"),
    );
    expect(orders.create).not.toHaveBeenCalled();
  });

  it("does not accept an admin account as the customer", async () => {
    const { service } = setup();
    const outcome = await service.createOrder(admin, {
      ...validInput,
      customerEmail: admin.email,
    });
    expect(outcome).toHaveProperty("fieldErrors.customerEmail");
  });

  it("maps package rule violations to the blast field", async () => {
    const { service } = setup();
    const outcome = await service.createOrder(admin, {
      ...validInput,
      packageId: BASIC_ID,
    });
    expect(outcome).toEqual({
      kind: "invalid",
      fieldErrors: {
        blastAddonAmount:
          "Kuota kirim WhatsApp tambahan hanya untuk paket dengan link personal per tamu.",
      },
    });
  });

  it("validates form input before any lookup", async () => {
    const { service } = setup();
    const outcome = await service.createOrder(admin, {
      ...validInput,
      packageId: "",
      blastAddonPriceIdr: "-5",
    });
    expect(outcome).toEqual({
      kind: "invalid",
      fieldErrors: {
        packageId: "Pilih paket.",
        blastAddonPriceIdr: "Harga tidak boleh negatif.",
      },
    });
  });
});

describe("OrderService.changeStatus", () => {
  it("applies an allowed transition", async () => {
    const { service, orders } = setup();
    expect(await service.changeStatus(admin, order.id, "paid")).toEqual({
      kind: "changed",
    });
    expect(orders.setStatus).toHaveBeenCalledWith(order.id, "paid");
  });

  it("refuses a transition the workflow does not allow", async () => {
    const { service, orders } = setup();
    const outcome = await service.changeStatus(admin, order.id, "completed");
    expect(outcome.kind).toBe("invalid_transition");
    expect(orders.setStatus).not.toHaveBeenCalled();
  });

  it("reports a missing order", async () => {
    const { service } = setup();
    expect(await service.changeStatus(admin, "nope", "paid")).toEqual({
      kind: "not_found",
    });
  });
});

describe("OrderService.getOrder", () => {
  it("lets customers see only their own orders", async () => {
    const { service } = setup();
    const stranger: Profile = { ...customer, id: "someone-else" };

    expect(await service.getOrder(customer, order.id)).toEqual(order);
    expect(await service.getOrder(stranger, order.id)).toBeNull();
    expect(await service.getOrder(admin, order.id)).toEqual(order);
  });
});

describe("OrderService.countOrdersByStatus", () => {
  it("gives admins the counts per status, and nobody else", async () => {
    const { service } = setup();
    expect((await service.countOrdersByStatus(admin)).awaiting_payment).toBe(1);
    expect(() => service.countOrdersByStatus(customer)).toThrow(ForbiddenError);
  });
});

describe("OrderService.overview", () => {
  it("is for admins only", async () => {
    const { service } = setup();
    expect((await service.overview(admin)).revenueThisMonthIdr).toBe(698_127);
    expect(() => service.overview(customer)).toThrow(ForbiddenError);
  });
});
