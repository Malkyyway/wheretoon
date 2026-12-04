import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";

export const metadata: Metadata = {
  title: { absolute: "Kebijakan Privasi | WhereToon" },
  description:
    "Kebijakan privasi WhereToon: data apa yang kami kumpulkan, kenapa, dan cara meminta penghapusan data.",
};

export default function PrivacyPage() {
  return (
    <LegalPage
      titleKey="legalPrivacyTitle"
      introKey="legalPrivacyIntro"
      contactEmail="malikaan21062006@gmail.com"
      sections={[
        { headingKey: "privacyCollectTitle", bodyKey: "privacyCollectBody" },
        { headingKey: "privacyWhyTitle", bodyKey: "privacyWhyBody" },
        { headingKey: "privacyNoTitle", bodyKey: "privacyNoBody" },
        { headingKey: "privacyThirdTitle", bodyKey: "privacyThirdBody" },
        { headingKey: "privacyCookiesTitle", bodyKey: "privacyCookiesBody" },
        { headingKey: "privacyDeleteTitle", bodyKey: "privacyDeleteBody" },
        {
          headingKey: "privacyAudienceTitle",
          bodyKey: "privacyAudienceBody",
        },
        { headingKey: "privacyContactTitle", bodyKey: "privacyContactBody" },
      ]}
    />
  );
}
