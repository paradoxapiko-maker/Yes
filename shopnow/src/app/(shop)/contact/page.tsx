import type { Metadata } from "next";
import ContactClient from "./ContactClient";

export const metadata: Metadata = {
  title: "Kontakta oss",
  description:
    "Kontakta Nowestes kundservice. Självbetjäning, vanliga frågor, kontaktformulär och kontaktvägar för kundsupport, press, karriär och partnerskap.",
};

export default function ContactPage() {
  return <ContactClient />;
}
