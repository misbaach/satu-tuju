import { z } from "zod";
import { emailField as email } from "@/application/shared/fields";
import { MIN_PASSWORD_LENGTH } from "@/domain/account/password-policy";

const MAX_FULL_NAME_LENGTH = 100;

export const signInSchema = z.object({
  email,
  password: z.string().min(1, "Password wajib diisi."),
});
export type SignInInput = z.infer<typeof signInSchema>;
export type SignInField = keyof SignInInput;

export const signUpSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(1, "Nama wajib diisi.")
    .max(
      MAX_FULL_NAME_LENGTH,
      `Nama maksimal ${MAX_FULL_NAME_LENGTH} karakter.`,
    ),
  email,
  password: z
    .string()
    .min(
      MIN_PASSWORD_LENGTH,
      `Password minimal ${MIN_PASSWORD_LENGTH} karakter.`,
    ),
});
export type SignUpInput = z.infer<typeof signUpSchema>;
export type SignUpField = keyof SignUpInput;

export const forgotPasswordSchema = z.object({ email });
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ForgotPasswordField = keyof ForgotPasswordInput;

export const resetPasswordSchema = z.object({
  password: z
    .string()
    .min(
      MIN_PASSWORD_LENGTH,
      `Password minimal ${MIN_PASSWORD_LENGTH} karakter.`,
    ),
});
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type ResetPasswordField = keyof ResetPasswordInput;
