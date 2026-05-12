import type { ReactNode } from "react";
import "@/styles/globals.css";

export const metadata = {
  title: "Treintickets — Administratie",
  description: "Beheer je treinritten, tickets en facturen vanuit één interface."
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="nl">
      <body>{children}</body>
    </html>
  );
}
