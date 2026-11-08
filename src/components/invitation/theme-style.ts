import "./typography.css";
import type { CSSProperties } from "react";
import {
  FONT_WEIGHT_VALUES,
  type FontRole,
  supportedWeight,
  type Theme,
} from "@/domain/invitation/theme";
import { FONT_STACKS, FONT_VARIABLE_CLASSES } from "./fonts";

/** Class names that must sit on the element carrying `themeStyle`. */
export const THEME_ROOT_CLASSES = FONT_VARIABLE_CLASSES;

function roleVariables(theme: Theme, role: FontRole) {
  const font = theme.fonts[role];
  const { weight, letterCase, scale } = theme.textStyles[role];
  return {
    [`--inv-font-${role}`]: FONT_STACKS[font],
    [`--inv-${role}-weight`]: FONT_WEIGHT_VALUES[supportedWeight(font, weight)],
    [`--inv-${role}-case`]: letterCase,
    [`--inv-${role}-scale`]: scale,
  };
}

/**
 * Exposes the theme as CSS variables (--inv-*) consumed by the invitation components;
 * typography.css turns the font variables into the inv-heading/accent/body classes.
 */
export function themeStyle(theme: Theme): CSSProperties {
  const { palette } = theme;
  return {
    "--inv-primary": palette.primary,
    "--inv-secondary": palette.secondary,
    "--inv-background": palette.background,
    "--inv-text": palette.text,
    "--inv-button": palette.button,
    "--inv-button-text": palette.buttonText,
    ...roleVariables(theme, "heading"),
    ...roleVariables(theme, "accent"),
    ...roleVariables(theme, "body"),
  } as CSSProperties;
}
