import type { Metadata } from "next";

export const metadata: Metadata = {
  title: {
    template: "%s | Feirafy",
    default: "Feirafy",
  },
};

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
