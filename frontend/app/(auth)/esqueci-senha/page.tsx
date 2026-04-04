import type { Metadata } from "next";
import EsqueciSenhaForm from "./EsqueciSenhaForm";

export const metadata: Metadata = {
  title: "Esqueci minha senha",
};

export default function EsqueciSenhaPage() {
  return <EsqueciSenhaForm />;
}
