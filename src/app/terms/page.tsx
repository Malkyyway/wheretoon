import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";

export const metadata: Metadata = {
  title: { absolute: "Ketentuan Layanan | WhereToon" },
  description:
    "Ketentuan layanan WhereToon, agregator komik legal: akun, list bacaan, dan penggunaan yang wajar.",
};

export default function TermsPage() {
  return (
    <LegalPage
      titleKey="legalTermsTitle"
      introKey="legalTermsIntro"
      contactEmail="malikaan21062006@gmail.com"
      sections={[
        { headingKey: "termsAboutTitle", bodyKey: "termsAboutBody" },
        { headingKey: "termsAccountsTitle", bodyKey: "termsAccountsBody" },
        { headingKey: "termsListTitle", bodyKey: "termsListBody" },
        { headingKey: "termsUseTitle", bodyKey: "termsUseBody" },
        { headingKey: "termsLinksTitle", bodyKey: "termsLinksBody" },
        { headingKey: "termsChangesTitle", bodyKey: "termsChangesBody" },
        { headingKey: "termsContactTitle", bodyKey: "termsContactBody" },
      ]}
    />
  );
}
