"use client";

import { type FormEvent, useActionState, useState } from "react";
import { toOrderAddons } from "@/application/order/order-addons";
import type { OrderablePackageOption } from "@/application/order/order-repository";
import { formatNumber, formatRupiah } from "@/components/ui/format";
import { SubmitButton } from "@/components/ui/submit-button";
import { TextField } from "@/components/ui/text-field";
import { BLAST_ADDON_STEP } from "@/domain/order/blast-quota";
import { buildOrderDraft } from "@/domain/order/order-draft";
import { DomainError } from "@/domain/shared/domain-error";
import { createOrderAction } from "../actions";
import {
  type CreateOrderFormValues,
  INITIAL_CREATE_ORDER_STATE,
  readCreateOrderForm,
} from "./form-state";

type Preview =
  | { readonly kind: "empty" }
  | { readonly kind: "invalid"; readonly message: string }
  | {
      readonly kind: "ok";
      readonly totalPriceIdr: number;
      readonly totalBlastQuota: number;
    };

/** Same domain rules as the server, so the admin sees the final totals before saving. */
function previewOrder(
  values: CreateOrderFormValues,
  packages: readonly OrderablePackageOption[],
): Preview {
  const pkg = packages.find((option) => option.id === values.packageId);
  if (!pkg) {
    return { kind: "empty" };
  }
  const addons = toOrderAddons({
    blastAddonAmount: Number(values.blastAddonAmount || 0),
    blastAddonPriceIdr: Number(values.blastAddonPriceIdr || 0),
    includeCustomization: values.includeCustomization,
    customizationNotes: values.customizationNotes,
    customizationPriceIdr: Number(values.customizationPriceIdr || 0),
  });
  try {
    const draft = buildOrderDraft(pkg, addons);
    return {
      kind: "ok",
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

export function OrderForm({
  packages,
}: {
  readonly packages: readonly OrderablePackageOption[];
}) {
  const [state, formAction] = useActionState(
    createOrderAction,
    INITIAL_CREATE_ORDER_STATE,
  );
  const [values, setValues] = useState(state.values);
  const preview = previewOrder(values, packages);
  const { fieldErrors } = state;

  const onChange = (event: FormEvent<HTMLFormElement>) =>
    setValues(readCreateOrderForm(new FormData(event.currentTarget)));

  return (
    <form
      action={formAction}
      onChange={onChange}
      noValidate
      className="space-y-6"
    >
      <TextField
        name="customerEmail"
        type="email"
        label="Email customer (akun yang sudah terdaftar)"
        autoComplete="off"
        defaultValue={state.values.customerEmail}
        error={fieldErrors.customerEmail}
      />

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium text-ink-soft">Paket</legend>
        {packages.map((pkg) => (
          <label
            key={pkg.id}
            className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border-2 border-ink bg-surface px-3 py-2.5 has-checked:border-ink has-checked:bg-paper"
          >
            <span className="flex items-center gap-2">
              <input
                type="radio"
                name="packageId"
                value={pkg.id}
                defaultChecked={state.values.packageId === pkg.id}
              />
              {pkg.name}
            </span>
            <span className="text-sm text-ink-soft">
              {formatRupiah(pkg.priceIdr)}
            </span>
          </label>
        ))}
        {fieldErrors.packageId ? (
          <p className="text-sm text-danger">{fieldErrors.packageId}</p>
        ) : null}
      </fieldset>

      <fieldset className="space-y-3 rounded-lg border border-line p-4">
        <legend className="px-1 text-sm font-medium text-ink-soft">
          Layanan tambahan: kuota kirim WhatsApp
        </legend>
        <div className="grid gap-3 sm:grid-cols-2">
          <TextField
            name="blastAddonAmount"
            type="number"
            inputMode="numeric"
            min={0}
            step={BLAST_ADDON_STEP}
            label={`Tambahan tamu (kelipatan ${BLAST_ADDON_STEP})`}
            defaultValue={state.values.blastAddonAmount}
            error={fieldErrors.blastAddonAmount}
          />
          <TextField
            name="blastAddonPriceIdr"
            type="number"
            inputMode="numeric"
            min={0}
            label="Harga add-on (Rp)"
            defaultValue={state.values.blastAddonPriceIdr}
            error={fieldErrors.blastAddonPriceIdr}
          />
        </div>
      </fieldset>

      <fieldset className="space-y-3 rounded-lg border border-line p-4">
        <legend className="px-1 text-sm font-medium text-ink-soft">
          Add-on kustomisasi undangan
        </legend>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            name="includeCustomization"
            defaultChecked={state.values.includeCustomization}
          />
          Tambahkan kustomisasi
        </label>
        <TextField
          name="customizationNotes"
          label="Catatan kustomisasi"
          defaultValue={state.values.customizationNotes}
          error={fieldErrors.customizationNotes}
        />
        <TextField
          name="customizationPriceIdr"
          type="number"
          inputMode="numeric"
          min={0}
          label="Harga add-on (Rp)"
          defaultValue={state.values.customizationPriceIdr}
          error={fieldErrors.customizationPriceIdr}
        />
      </fieldset>

      <output
        aria-live="polite"
        className="block rounded-lg bg-ink p-4 text-white"
      >
        {preview.kind === "ok" ? (
          <>
            <span className="block text-sm text-white/70">Total pesanan</span>
            <span className="block text-2xl font-semibold">
              {formatRupiah(preview.totalPriceIdr)}
            </span>
            <span className="block text-sm text-white/70">
              Kuota kirim WhatsApp: {formatNumber(preview.totalBlastQuota)} tamu
            </span>
          </>
        ) : (
          <span className="text-sm text-white/70">
            {preview.kind === "invalid"
              ? preview.message
              : "Pilih paket untuk melihat total."}
          </span>
        )}
      </output>

      <SubmitButton pendingLabel="MenyimpanÃ¢â‚¬Â¦">Catat pesanan</SubmitButton>
    </form>
  );
}
