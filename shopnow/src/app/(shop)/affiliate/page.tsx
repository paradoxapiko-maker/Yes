import type { Metadata } from "next";
import AffiliateClient from "./AffiliateClient";

export const metadata: Metadata = {
  title: "Partnerprogram",
  description:
    "Information om NU75:s partnerprogram, samarbetsformer för kreatörer, affiliates och företag samt intresseanmälan.",
};

export default function AffiliatePage() {
  return <AffiliateClient />;
}
