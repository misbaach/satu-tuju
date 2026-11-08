import { z } from "zod";

/**
 * Editable-field definitions stored in `library_items.props_schema`. They describe the
 * property panel without any code, so admins can relabel or reorder fields from the database.
 * The editor turns them into form controls; the block schemas still validate the values.
 */
export type EditorField =
  | {
      readonly type: "text" | "textarea" | "url";
      readonly label: string;
      readonly placeholder?: string | undefined;
    }
  | {
      readonly type: "date" | "time" | "datetime" | "image";
      readonly label: string;
    }
  | {
      readonly type: "select" | "radio";
      readonly label: string;
      readonly options: readonly { label: string; value: string }[];
    }
  | {
      readonly type: "array";
      readonly label: string;
      readonly fields: EditorFieldMap;
      /** Sub-field shown as each item's title in the list. */
      readonly itemLabel?: string | undefined;
      readonly min?: number | undefined;
      readonly max?: number | undefined;
    };

export type EditorFieldMap = Readonly<Record<string, EditorField>>;

const label = z.string().trim().min(1).max(80);

const editorFieldSchema: z.ZodType<EditorField> = z.lazy(() =>
  z.discriminatedUnion("type", [
    z.object({
      type: z.enum(["text", "textarea", "url"]),
      label,
      placeholder: z.string().max(120).optional(),
    }),
    z.object({ type: z.enum(["date", "time", "datetime", "image"]), label }),
    z.object({
      type: z.enum(["select", "radio"]),
      label,
      options: z.array(z.object({ label, value: z.string() })).min(1),
    }),
    z.object({
      type: z.literal("array"),
      label,
      fields: z.record(z.string(), editorFieldSchema),
      itemLabel: z.string().optional(),
      min: z.int().nonnegative().optional(),
      max: z.int().positive().optional(),
    }),
  ]),
);

const propsSchemaSchema = z.object({
  fields: z.record(z.string(), editorFieldSchema),
});

/** Null when the stored definition is malformed (the component is then left out). */
export function parseEditorFields(raw: unknown): EditorFieldMap | null {
  const parsed = propsSchemaSchema.safeParse(raw);
  return parsed.success ? parsed.data.fields : null;
}
