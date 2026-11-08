"use client";

import type { Field, Fields } from "@puckeditor/core";
import type {
  EditorField,
  EditorFieldMap,
} from "@/domain/editor/editor-fields";
import type { ImageAsset } from "@/domain/invitation/block-schemas";
import type { EditorEnvironment } from "./editor-context";
import {
  PlainDateTimeField,
  ZonedDateTimeField,
} from "./fields/date-time-fields";
import { ImageField } from "./fields/image-field";

/** Turns a database field definition into the Puck form control that edits it. */
export function toPuckField(
  field: EditorField,
  environment: EditorEnvironment,
): Field {
  switch (field.type) {
    case "text":
    case "url":
      return {
        type: "text",
        label: field.label,
        placeholder: field.placeholder,
      };
    case "textarea":
      return {
        type: "textarea",
        label: field.label,
        placeholder: field.placeholder,
      };
    case "select":
    case "radio":
      return {
        type: field.type,
        label: field.label,
        options: [...field.options],
      };
    case "date":
    case "time": {
      const inputType = field.type;
      return {
        type: "custom",
        label: field.label,
        render: ({ value, onChange }) => (
          <PlainDateTimeField
            type={inputType}
            label={field.label}
            value={value}
            onChange={onChange}
          />
        ),
      };
    }
    case "datetime":
      return {
        type: "custom",
        label: field.label,
        render: ({ value, onChange }) => (
          <ZonedDateTimeField
            label={field.label}
            value={value}
            onChange={onChange}
          />
        ),
      };
    case "image":
      return {
        type: "custom",
        label: field.label,
        // Packages without photos never see image fields.
        visible: environment.photosAllowed,
        render: ({ value, onChange }) => (
          <ImageField
            label={field.label}
            value={value as ImageAsset | undefined}
            onChange={onChange}
            environment={environment}
          />
        ),
      };
    case "array":
      return {
        type: "array",
        label: field.label,
        arrayFields: toPuckFields(field.fields, environment),
        ...(field.min === undefined ? {} : { min: field.min }),
        ...(field.max === undefined ? {} : { max: field.max }),
        defaultItemProps: {},
        getItemSummary: (item: Record<string, unknown>, index?: number) => {
          const summary = field.itemLabel ? item[field.itemLabel] : undefined;
          return typeof summary === "string" && summary
            ? summary
            : `${field.label} ${(index ?? 0) + 1}`;
        },
      };
  }
}

export function toPuckFields(
  fields: EditorFieldMap,
  environment: EditorEnvironment,
): Fields {
  return Object.fromEntries(
    Object.entries(fields).map(([name, field]) => [
      name,
      toPuckField(field, environment),
    ]),
  );
}
