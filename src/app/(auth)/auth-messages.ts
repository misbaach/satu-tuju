import type { AuthErrorCode } from "@/application/auth/auth-gateway";

export const AUTH_ERROR_MESSAGES: Readonly<Record<AuthErrorCode, string>> = {
  invalid_credentials: "Email atau password salah.",
  email_already_registered: "Email ini sudah terdaftar. Silakan masuk.",
  email_not_confirmed:
    "Email belum dikonfirmasi. Cek kotak masuk email kamu terlebih dahulu.",
  weak_password: "Password terlalu lemah. Gunakan kombinasi yang lebih kuat.",
  rate_limited: "Terlalu banyak percobaan. Coba lagi beberapa menit lagi.",
  session_missing:
    "Sesi reset sudah tidak berlaku. Minta tautan reset baru dari halaman Lupa password.",
  unexpected: "Terjadi kesalahan. Silakan coba lagi.",
};

export const FORGOT_PASSWORD_SENT_MESSAGE =
  "Jika email itu terdaftar, kami sudah mengirim tautan untuk membuat password baru. Cek kotak masuk dan folder spam.";
export const RESET_PASSWORD_MISSING_SESSION_MESSAGE =
  "Tautan reset tidak valid atau sudah kedaluwarsa. Minta tautan baru untuk melanjutkan.";

/** Value of the `?error=` query param when the sign-in redirect flow fails. */
export const SIGN_IN_FLOW_ERROR = "masuk-gagal";
export const SIGN_IN_FLOW_ERROR_MESSAGE =
  "Proses masuk gagal atau dibatalkan. Silakan coba lagi.";
