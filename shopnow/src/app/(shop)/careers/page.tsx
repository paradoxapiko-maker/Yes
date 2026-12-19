import type { Metadata } from "next";
import CareersClient from "./CareersClient";

export const metadata: Metadata = {
  title: "Karriär",
  description:
    "Karriärmöjligheter, arbetsområden och ansökningsinformation hos NU75.",
};

export default function CareersPage() {
  return <CareersClient />;
}
