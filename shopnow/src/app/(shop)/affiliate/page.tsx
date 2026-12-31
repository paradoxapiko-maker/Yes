import type { Metadata } from "next";
import AffiliateClient from "./AffiliateClient";

export const metadata: Metadata = {
  title: "Partnerprogram",
  description:
    "Information om Nowestes partnerprogram, samarbetsformer för kreatörer, affiliates och företag samt intresseanmälan.",
};

export default function AffiliatePage() {
  return <AffiliateClient />;
}
