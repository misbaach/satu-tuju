"use client";

import { FieldLabel } from "@puckeditor/core";
import { useState } from "react";
import { assetUrl } from "@/domain/invitation/asset-url";
import type { ImageAsset } from "@/domain/invitation/block-schemas";
import type { EditorEnvironment } from "../editor-context";
import { resizeImage } from "../resize-image";

export function ImageField({
  label,
  value,
  onChange,
  environment,
}: {
  readonly label: string;
  readonly value: ImageAsset | undefined;
  readonly onChange: (value: ImageAsset | undefined) => void;
  readonly environment: EditorEnvironment;
}) {
  const [status, setStatus] = useState<string | null>(null);

  async function upload(file: File) {
    setStatus("Mengunggah…");
    try {
      const resized = await resizeImage(file);
      const formData = new FormData();
      formData.set("file", resized.blob);
      formData.set("width", String(resized.width));
      formData.set("height", String(resized.height));
      const result = await environment.uploadImage(formData);
      if (result.ok) {
        onChange(result.image);
        setStatus(null);
      } else {
        setStatus(result.message);
      }
    } catch (error) {
      setStatus(
        error instanceof Error ? error.message : "Gagal mengunggah foto.",
      );
    }
  }

  return (
    <FieldLabel label={label} el="div">
      <div className="space-y-2">
        {value ? (
          // biome-ignore lint/performance/noImgElement: editor preview of a Storage image
          <img
            src={assetUrl(value.path, environment.assetBaseUrl)}
            alt=""
            width={value.width}
            height={value.height}
            className="h-24 w-full rounded object-cover"
          />
        ) : null}
        <div className="flex gap-2 text-sm">
          <label className="cursor-pointer rounded border border-line-strong bg-surface px-3 py-1.5">
            {value ? "Ganti foto" : "Pilih foto"}
            <input
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) {
                  void upload(file);
                }
                event.target.value = "";
              }}
            />
          </label>
          {value ? (
            <button
              type="button"
              className="text-danger"
              onClick={() => onChange(undefined)}
            >
              Hapus
            </button>
          ) : null}
        </div>
        {status ? <p className="text-xs text-ink-soft">{status}</p> : null}
      </div>
    </FieldLabel>
  );
}
