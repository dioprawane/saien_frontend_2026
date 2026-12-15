import { Roboto } from "next/font/google";

// Police de la page SAIEN Summit (titres très gras, style « congrès »).
export const summitFont = Roboto({
  subsets: ["latin"],
  weight: ["300", "400", "500", "700", "900"],
  display: "swap",
});
