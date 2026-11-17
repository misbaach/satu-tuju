import type { OrderView } from "@/application/order/order-repository";
import { formatNumber, formatRupiah } from "@/components/ui/format";
import type { OrderAddon } from "@/domain/order/order-draft";

function addonLabel(addon: OrderAddon): string {
  return addon.type === "blast_quota"
    ? `Tambah kuota kirim WhatsApp ${formatNumber(addon.blastAmount)} tamu`
    : `Kustomisasi undangan${addon.notes ? ` — ${addon.notes}` : ""}`;
}

/**
 * What the package itself cost on this order: the total without the add-ons. Differs
 * from the list price when the admin recorded an agreed price (Medium, Pro).
 */
export function packagePriceOf(
  order: Pick<OrderView, "addons" | "totalPriceIdr">,
): number {
  return order.addons.reduce(
    (rest, addon) => rest - addon.priceIdr,
    order.totalPriceIdr,
  );
}

/** "Ringkasan Pesanan": line items and totals as recorded by the admin. */
export function OrderSummary({
  order,
  showTotal = true,
}: {
  readonly order: Pick<
    OrderView,
    "package" | "addons" | "totalPriceIdr" | "totalBlastQuota"
  >;
  /** Hidden when the surrounding card shows the transfer amount instead. */
  readonly showTotal?: boolean;
}) {
  return (
    <dl className="space-y-2 text-sm">
      <div className="flex justify-between gap-4">
        <dt>Paket {order.package.name}</dt>
        <dd className="tabular-nums">{formatRupiah(packagePriceOf(order))}</dd>
      </div>
      {order.addons.map((addon) => (
        <div
          key={addonLabel(addon)}
          className="flex justify-between gap-4 text-ink-soft"
        >
          <dt>{addonLabel(addon)}</dt>
          <dd className="tabular-nums">{formatRupiah(addon.priceIdr)}</dd>
        </div>
      ))}
      {showTotal ? (
        <div className="flex justify-between gap-4 border-t border-line pt-2 font-semibold">
          <dt>Total</dt>
          <dd className="tabular-nums">{formatRupiah(order.totalPriceIdr)}</dd>
        </div>
      ) : null}
      <div className="flex justify-between gap-4 text-ink-soft">
        <dt>Kuota kirim WhatsApp</dt>
        <dd className="tabular-nums">
          {order.totalBlastQuota > 0
            ? `${formatNumber(order.totalBlastQuota)} tamu`
            : "Sebar manual (1 link umum)"}
        </dd>
      </div>
    </dl>
  );
}
