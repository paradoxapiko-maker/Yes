import type { Metadata } from "next";
import FaqClient from "./FaqClient";

export const metadata: Metadata = {
  title: "Vanliga frågor (FAQ)",
  description:
    "Hitta snabba svar på vanliga frågor om beställningar, betalningar, frakt, spårning, returer, återbetalningar, reklamationer och kundservice hos Noweste.",
};

export default function FAQPage() {
  return <FaqClient />;
}
