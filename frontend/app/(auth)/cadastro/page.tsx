import type { Metadata } from "next";
import CadastroWizard from "./CadastroWizard";

export const metadata: Metadata = {
  title: "Criar conta",
};

export default function CadastroPage() {
  return <CadastroWizard />;
}
