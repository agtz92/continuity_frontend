import type { Metadata } from "next";
import LegalPage, { legalMetadata } from "@/components/marketing/LegalPage";

export const metadata: Metadata = legalMetadata("es", "deleteAccount");

export default function Page() {
  return <LegalPage locale="es" kind="deleteAccount" />;
}
