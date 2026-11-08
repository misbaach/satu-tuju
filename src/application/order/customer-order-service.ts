import { isAdmin, type Profile } from "@/domain/account/profile";
import { checkProofFile, isProofPathFor } from "@/domain/order/payment";
import type {
  OrderablePackageOption,
  OrderablePackageRepository,
  OrderRepository,
} from "./order-repository";

export type CreateOwnOrderResult =
  | { readonly kind: "created"; readonly orderId: string }
  | { readonly kind: "too_many_unpaid" }
  | { readonly kind: "package_unavailable" };

export type PlaceOrderErrorCode =
  | "admin"
  | "missing_package"
  | "package_unavailable"
  | "too_many_unpaid";

export type PlaceOrderOutcome =
  | { readonly kind: "created"; readonly orderId: string }
  | {
      readonly kind: "rejected";
      readonly code: PlaceOrderErrorCode;
      readonly message: string;
    };

export type SubmitProofOutcome =
  | { readonly kind: "submitted" }
  | { readonly kind: "rejected"; readonly message: string };

export interface CustomerOrderRepository {
  createOwnOrder(packageId: string): Promise<CreateOwnOrderResult>;
  submitPaymentProof(orderId: string, proofPath: string): Promise<boolean>;
}

export interface ProofStorage {
  /** Uploads the proof into this order's folder and returns its object path. */
  uploadProof(
    orderId: string,
    file: { readonly bytes: Uint8Array; readonly contentType: string },
  ): Promise<string>;
}

/**
 * Self-service ordering with manual transfer: the customer orders a package, pays the
 * total plus its unique code, uploads the proof, and the team verifies it.
 */
export class CustomerOrderService {
  constructor(
    private readonly checkout: CustomerOrderRepository,
    private readonly proofs: ProofStorage,
    private readonly packages: OrderablePackageRepository,
    private readonly orders: OrderRepository,
  ) {}

  listPackages(): Promise<readonly OrderablePackageOption[]> {
    return this.packages.listActive();
  }

  async placeOrder(
    actor: Profile,
    packageId: string,
  ): Promise<PlaceOrderOutcome> {
    if (isAdmin(actor)) {
      return {
        kind: "rejected",
        code: "admin",
        message: "Akun admin tidak bisa memesan. Masuk dengan akun customer.",
      };
    }
    if (!packageId) {
      return {
        kind: "rejected",
        code: "missing_package",
        message: "Pilih paket terlebih dahulu.",
      };
    }
    const pkg = await this.packages.findActiveById(packageId);
    if (!pkg) {
      return {
        kind: "rejected",
        code: "package_unavailable",
        message: "Paket ini sudah tidak tersedia.",
      };
    }
    const result = await this.checkout.createOwnOrder(pkg.id);
    switch (result.kind) {
      case "created":
        return result;
      case "too_many_unpaid":
        return {
          kind: "rejected",
          code: "too_many_unpaid",
          message:
            "Selesaikan pembayaran pesanan sebelumnya dulu (maksimal 3 pesanan belum dibayar).",
        };
      case "package_unavailable":
        return {
          kind: "rejected",
          code: "package_unavailable",
          message: "Paket ini sudah tidak tersedia.",
        };
    }
  }

  async uploadProof(
    actor: Profile,
    orderId: string,
    file: {
      readonly bytes: Uint8Array;
      readonly contentType: string;
      readonly size: number;
    },
  ): Promise<SubmitProofOutcome> {
    if (isAdmin(actor)) {
      return {
        kind: "rejected",
        message: "Hanya customer yang bisa mengunggah.",
      };
    }
    const order = await this.orders.findById(orderId);
    if (!order || order.customer.id !== actor.id) {
      return { kind: "rejected", message: "Pesanan tidak ditemukan." };
    }
    if (
      order.status !== "awaiting_payment" &&
      order.status !== "awaiting_verification"
    ) {
      return {
        kind: "rejected",
        message: "Pesanan ini tidak menunggu pembayaran.",
      };
    }
    const problem = checkProofFile(file);
    if (problem === "type") {
      return {
        kind: "rejected",
        message: "Gunakan foto (JPG, PNG, WebP) atau PDF bukti transfer.",
      };
    }
    if (problem === "size") {
      return {
        kind: "rejected",
        message: "Ukuran file maksimal 5 MB.",
      };
    }
    const path = await this.proofs.uploadProof(orderId, file);
    if (!isProofPathFor(orderId, path)) {
      return { kind: "rejected", message: "Bukti transfer tidak valid." };
    }
    const saved = await this.checkout.submitPaymentProof(orderId, path);
    return saved
      ? { kind: "submitted" }
      : {
          kind: "rejected",
          message: "Pesanan ini tidak bisa menerima bukti bayar.",
        };
  }
}
