"use client";

import Link from "next/link";
import {
  type FormEvent,
  type ReactNode,
  useActionState,
  useState,
} from "react";
import { toOrderAddons } from "@/application/order/order-addons";
import { agreedPackagePrice } from "@/application/order/package-price";
import { buttonClass } from "@/components/ui/button-styles";
import { formatNumber, formatRupiah } from "@/components/ui/format";
import { SubmitButton } from "@/components/ui/submit-button";
import { ROUTES } from "@/config/routes";
import { BLAST_ADDON_STEP } from "@/domain/order/blast-quota";
import { buildOrderDraft } from "@/domain/order/order-draft";
import { DomainError } from "@/domain/shared/domain-error";
import { createOrderAction } from "../actions";
import {
  type CreateOrderFormValues,
  INITIAL_CREATE_ORDER_STATE,
  readCreateOrderForm,
} from "./form-state";

/** A package as the form shows it: the orderable option plus its price-list facts. */
export interface OrderPackageChoice {
  readonly id: string;
  readonly name: string;
  readonly linkMode: "public" | "per_guest";
  readonly blastQuota: number;
  readonly priceIdr: number;
  readonly selfCheckout: boolean;
  /** "Basic", "Medium · …": the group heading. */
  readonly group: string;
  /** "Rp 125.000", "Rp 450.000–550.000", "Mulai Rp 750.000". */
  readonly priceText: string;
  /** "Aktif 3 bulan · galeri maks. 10 foto". */
  readonly detail: string;
}

type Preview =
  | { readonly kind: "empty" }
  | { readonly kind: "invalid"; readonly message: string }
  | {
      readonly kind: "ok";
      readonly packagePriceIdr: number;
      readonly blastPriceIdr: number;
      readonly customizationPriceIdr: number;
      readonly totalPriceIdr: number;
      readonly totalBlastQuota: number;
    };

/** Same domain rules as the server, so the admin sees the final totals before saving. */
function previewOrder(
  values: CreateOrderFormValues,
  pkg: OrderPackageChoice | undefined,
): Preview {
  if (!pkg) return { kind: "empty" };
  const addons = toOrderAddons({
    blastAddonAmount: Number(values.blastAddonAmount || 0),
    blastAddonPriceIdr: Number(values.blastAddonPriceIdr || 0),
    includeCustomization: values.includeCustomization,
    customizationNotes: values.customizationNotes,
    customizationPriceIdr: Number(values.customizationPriceIdr || 0),
  });
  const price = agreedPackagePrice(
    pkg,
    values.packagePriceIdr ? Number(values.packagePriceIdr) : undefined,
  );
  try {
    const draft = buildOrderDraft({ ...pkg, priceIdr: price }, addons);
    const sum = (type: "blast_quota" | "customization") =>
      addons
        .filter((addon) => addon.type === type)
        .reduce((total, addon) => total + addon.priceIdr, 0);
    return {
      kind: "ok",
      packagePriceIdr: price,
      blastPriceIdr: sum("blast_quota"),
      customizationPriceIdr: sum("customization"),
      totalPriceIdr: draft.totalPriceIdr,
      totalBlastQuota: draft.totalBlastQuota,
    };
  } catch (error) {
    if (error instanceof DomainError) {
      return { kind: "invalid", message: error.message };
    }
    throw error;
  }
}

const CARD = "rounded-2xl border border-line bg-surface p-5 sm:p-6";
const LABEL = "block text-[15px] font-semibold text-ink";
const INPUT =
  "mt-2 block min-h-12 w-full rounded-xl border border-line bg-surface px-4 text-[15px] text-ink outline-none placeholder:text-ink-soft focus:border-ink focus:ring-2 focus:ring-brand/40 read-only:bg-paper aria-invalid:border-danger disabled:bg-paper disabled:text-ink-soft";

function FieldError({ children }: { readonly children?: ReactNode }) {
  return children ? (
    <p className="mt-1.5 text-sm text-danger">{children}</p>
  ) : null;
}

function PackageCards({
  packages,
  selectedId,
  defaultId,
}: {
  readonly packages: readonly OrderPackageChoice[];
  readonly selectedId: string;
  readonly defaultId: string;
}) {
  const groups = Map.groupBy(packages, (pkg) => pkg.group);
  return (
    <div className="space-y-5">
      {[...groups].map(([group, items]) => (
        <div key={group} className="space-y-2">
          <p className="text-xs font-semibold tracking-wider text-ink-soft uppercase">
            {group}
          </p>
          {items.map((pkg) => (
            <label
              key={pkg.id}
              className={`flex cursor-pointer items-center gap-4 rounded-2xl border px-4 py-3.5 transition-colors ${selectedId === pkg.id ? "border-brand bg-brand-soft/60" : "border-line hover:bg-paper"}`}
            >
              <input
                type="radio"
                name="packageId"
                value={pkg.id}
                defaultChecked={defaultId === pkg.id}
                className="size-5 shrink-0 accent-ink"
              />
              <span className="min-w-0 flex-1">
                <span className="block font-semibold text-ink">{pkg.name}</span>
                <span className="block text-sm text-ink-soft">
                  {pkg.detail}
                </span>
              </span>
              <span className="shrink-0 text-right font-bold text-ink tabular-nums">
                {pkg.priceText}
              </span>
            </label>
          ))}
        </div>
      ))}
    </div>
  );
}

function SummaryRow({
  label,
  value,
  strong = false,
}: {
  readonly label: string;
  readonly value: number;
  readonly strong?: boolean;
}) {
  return (
    <div className="flex justify-between gap-4 text-[15px]">
      <dt className={strong ? "text-ink" : "text-ink-soft"}>{label}</dt>
      <dd className="text-ink tabular-nums">{formatRupiah(value)}</dd>
    </div>
  );
}

function Summary({
  preview,
  pkg,
}: {
  readonly preview: Preview;
  readonly pkg: OrderPackageChoice | undefined;
}) {
  return (
    <aside className={`${CARD} space-y-4 lg:sticky lg:top-6`}>
      <h2 className="text-lg font-bold text-ink">Ringkasan pesanan</h2>
      <output aria-live="polite" className="block">
        {preview.kind === "ok" && pkg ? (
          <>
            <dl className="space-y-2.5 border-b border-line pb-4">
              <SummaryRow
                label={pkg.name}
                value={preview.packagePriceIdr}
                strong
              />
              <SummaryRow
                label="Add-on WhatsApp"
                value={preview.blastPriceIdr}
              />
              <SummaryRow
                label="Kustomisasi"
                value={preview.customizationPriceIdr}
              />
            </dl>
            <p className="flex items-baseline justify-between gap-3 pt-4">
              <span className="text-[15px] text-ink">Total</span>
              <span className="text-3xl font-bold tracking-tight text-ink tabular-nums">
                {formatRupiah(preview.totalPriceIdr)}
              </span>
            </p>
            <p className="mt-3 text-sm text-ink-soft">
              Pesanan manual tidak memakai kode unik: cocokkan transfer dengan
              total ini. {pkg.detail}. Kuota kirim WhatsApp:{" "}
              {preview.totalBlastQuota > 0
                ? `${formatNumber(preview.totalBlastQuota)} tamu`
                : "sebar manual (1 link umum)"}
              .
            </p>
          </>
        ) : (
          <p className="text-sm text-ink-soft">
            {preview.kind === "invalid"
              ? preview.message
              : "Pilih paket untuk melihat total."}
          </p>
        )}
      </output>
      <SubmitButton pendingLabel="Menyimpan…">Catat pesanan</SubmitButton>
      <Link
        href={ROUTES.adminOrders}
        className={`${buttonClass("quiet")} w-full`}
      >
        Batal
      </Link>
    </aside>
  );
}

export function OrderForm({
  packages,
}: {
  readonly packages: readonly OrderPackageChoice[];
}) {
  const [state, formAction] = useActionState(
    createOrderAction,
    INITIAL_CREATE_ORDER_STATE,
  );
  const [values, setValues] = useState(state.values);
  const pkg = packages.find((option) => option.id === values.packageId);
  const preview = previewOrder(values, pkg);
  const { fieldErrors } = state;
  const perGuest = pkg?.linkMode === "per_guest";

  const onChange = (event: FormEvent<HTMLFormElement>) => {
    const next = readCreateOrderForm(new FormData(event.currentTarget));
    // A new package starts from its list price; the admin then types the agreed one.
    if (next.packageId !== values.packageId) {
      const chosen = packages.find((option) => option.id === next.packageId);
      const field = event.currentTarget.elements.namedItem("packagePriceIdr");
      if (chosen && field instanceof HTMLInputElement) {
        field.value = formatNumber(chosen.priceIdr);
      }
      setValues({
        ...next,
        packagePriceIdr: chosen ? String(chosen.priceIdr) : "",
      });
      return;
    }
    setValues(next);
  };

  return (
    <form
      action={formAction}
      onChange={onChange}
      noValidate
      className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start"
    >
      <div className="min-w-0 space-y-5">
        <section className={CARD}>
          <label htmlFor="customerEmail" className={LABEL}>
            Email customer
          </label>
          <input
            id="customerEmail"
            name="customerEmail"
            type="email"
            autoComplete="off"
            placeholder="nama@email.com"
            defaultValue={state.values.customerEmail}
            aria-invalid={fieldErrors.customerEmail ? true : undefined}
            className={INPUT}
          />
          <FieldError>{fieldErrors.customerEmail}</FieldError>
          <p className="mt-2 text-sm text-ink-soft">
            Harus akun yang sudah terdaftar.
          </p>
        </section>

        <fieldset className={CARD}>
          <legend className="float-left mb-4 w-full text-lg font-bold text-ink">
            Paket
          </legend>
          <div className="clear-both">
            <PackageCards
              packages={packages}
              selectedId={values.packageId}
              defaultId={state.values.packageId}
            />
            <FieldError>{fieldErrors.packageId}</FieldError>
            <div className="mt-5">
              <label htmlFor="packagePriceIdr" className={LABEL}>
                Harga paket final (Rp)
              </label>
              <input
                id="packagePriceIdr"
                name="packagePriceIdr"
                inputMode="numeric"
                readOnly={!pkg || pkg.selfCheckout}
                defaultValue={
                  state.values.packagePriceIdr
                    ? formatNumber(Number(state.values.packagePriceIdr))
                    : ""
                }
                aria-invalid={fieldErrors.packagePriceIdr ? true : undefined}
                aria-describedby="packagePriceHint"
                className={INPUT}
              />
              <FieldError>{fieldErrors.packagePriceIdr}</FieldError>
              <p id="packagePriceHint" className="mt-2 text-sm text-ink-soft">
                Terisi otomatis untuk Basic. Untuk Medium dan Pro, isi sesuai
                kesepakatan.
              </p>
            </div>
          </div>
        </fieldset>

        <section className={CARD}>
          <h2 className="mb-4 text-lg font-bold text-ink">Add-on</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="blastAddonAmount" className={LABEL}>
                Tambahan penerima WhatsApp
              </label>
              <input
                id="blastAddonAmount"
                name="blastAddonAmount"
                type="number"
                inputMode="numeric"
                min={0}
                step={BLAST_ADDON_STEP}
                disabled={!perGuest}
                defaultValue={state.values.blastAddonAmount}
                aria-invalid={fieldErrors.blastAddonAmount ? true : undefined}
                className={INPUT}
              />
              <FieldError>{fieldErrors.blastAddonAmount}</FieldError>
            </div>
            <div>
              <label htmlFor="blastAddonPriceIdr" className={LABEL}>
                Harga add-on (Rp)
              </label>
              <input
                id="blastAddonPriceIdr"
                name="blastAddonPriceIdr"
                type="number"
                inputMode="numeric"
                min={0}
                disabled={!perGuest}
                defaultValue={state.values.blastAddonPriceIdr}
                aria-invalid={fieldErrors.blastAddonPriceIdr ? true : undefined}
                className={INPUT}
              />
              <FieldError>{fieldErrors.blastAddonPriceIdr}</FieldError>
            </div>
          </div>
          <p className="mt-2 text-sm text-ink-soft">
            {perGuest || !pkg
              ? `Kelipatan ${BLAST_ADDON_STEP} penerima`
              : "Hanya untuk Medium dan Pro; Basic dikirim sendiri oleh customer."}
          </p>

          <div className="mt-5 border-t border-line pt-5">
            <label className="flex cursor-pointer items-center gap-3">
              <input
                type="checkbox"
                name="includeCustomization"
                defaultChecked={state.values.includeCustomization}
                className="size-5 accent-ink"
              />
              <span className="font-semibold text-ink">
                Tambahkan kustomisasi undangan
              </span>
              {values.includeCustomization ? null : (
                <span className="text-sm text-ink-soft">
                  · catatan dan harga muncul di sini
                </span>
              )}
            </label>
            {/* Kept in the form when hidden, so the values survive a toggle. */}
            <div
              hidden={!values.includeCustomization}
              className="mt-4 grid gap-4 sm:grid-cols-[minmax(0,1fr)_200px]"
            >
              <div>
                <label htmlFor="customizationNotes" className={LABEL}>
                  Catatan kustomisasi
                </label>
                <input
                  id="customizationNotes"
                  name="customizationNotes"
                  defaultValue={state.values.customizationNotes}
                  aria-invalid={
                    fieldErrors.customizationNotes ? true : undefined
                  }
                  className={INPUT}
                />
                <FieldError>{fieldErrors.customizationNotes}</FieldError>
              </div>
              <div>
                <label htmlFor="customizationPriceIdr" className={LABEL}>
                  Harga (Rp)
                </label>
                <input
                  id="customizationPriceIdr"
                  name="customizationPriceIdr"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  defaultValue={state.values.customizationPriceIdr}
                  aria-invalid={
                    fieldErrors.customizationPriceIdr ? true : undefined
                  }
                  className={INPUT}
                />
                <FieldError>{fieldErrors.customizationPriceIdr}</FieldError>
              </div>
            </div>
          </div>
        </section>
      </div>

      <Summary preview={preview} pkg={pkg} />
    </form>
  );
}
