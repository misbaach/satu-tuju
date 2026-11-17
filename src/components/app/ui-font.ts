import { Plus_Jakarta_Sans } from "next/font/google";

/** The app's UI font (customer area, admin, sign-in; see the design mockups). */
export const uiSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-ui-sans",
});
