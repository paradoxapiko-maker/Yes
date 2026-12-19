import type { Metadata } from "next";
import FaqClient from "./FaqClient";

export const metadata: Metadata = {
  title: "Vanliga frågor (FAQ)",
  description:
    "Hitta snabba svar på vanliga frågor om beställningar, betalningar, frakt, spårning, returer, återbetalningar, reklamationer och kundservice hos NU75.",
};

export default function FAQPage() {
  return <FaqClient />;
}
