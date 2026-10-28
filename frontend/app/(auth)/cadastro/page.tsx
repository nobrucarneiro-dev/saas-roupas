import type { Metadata } from "next";
import CadastroWizard from "./CadastroWizard";
import { AuthPageShell } from "@/components/auth/AuthPageShell";

export const metadata: Metadata = {
  title: "Criar conta",
};

export default function CadastroPage() {
  return (
    <AuthPageShell wide>
      <CadastroWizard />
    </AuthPageShell>
  );
}
