import type { ImageAsset } from "@/domain/invitation/block-schemas";

export type UploadImageResult =
  | { readonly ok: true; readonly image: ImageAsset }
  | { readonly ok: false; readonly message: string };

/** Capabilities the route hands to the editor (the editor never talks to the server itself). */
export interface EditorEnvironment {
  readonly assetBaseUrl: string;
  readonly photosAllowed: boolean;
  readonly uploadImage: (formData: FormData) => Promise<UploadImageResult>;
}
