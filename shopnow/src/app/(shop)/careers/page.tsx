import type { Metadata } from "next";
import CareersClient from "./CareersClient";

export const metadata: Metadata = {
  title: "Karriär",
  description:
    "Karriärmöjligheter, arbetsområden och ansökningsinformation hos Noweste.",
};

export default function CareersPage() {
  return <CareersClient />;
}
