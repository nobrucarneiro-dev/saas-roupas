import type { Metadata } from "next";
import EsqueciSenhaForm from "./EsqueciSenhaForm";
import { AuthPageShell } from "@/components/auth/AuthPageShell";

export const metadata: Metadata = {
  title: "Esqueci minha senha",
};

export default function EsqueciSenhaPage() {
  return (
    <AuthPageShell>
      <EsqueciSenhaForm />
    </AuthPageShell>
  );
}
