"use client";

import { Suspense } from "react";
import dynamic from "next/dynamic";

/**
 * Tar bort de tunga marknadsförings-/spårnings-widgetarna från den initiala
 * JS-bundeln och hydreringen. De renderas ändå uteslutande på klienten
 * (cookies, searchParams, timers), så ssr:false ändrar inte synligt beteende –
 * de laddas direkt efter sidans kritiska innehåll i stället för att blockera den.
 */
const CustomerActivityTracker = dynamic(
  () => import("@/components/marketing/CustomerActivityTracker"),
  { ssr: false }
);
const PostConfirmationOffersExperience = dynamic(
  () => import("@/components/marketing/PostConfirmationOffersExperience"),
  { ssr: false }
);
const SheinCouponPopupSystem = dynamic(
  () => import("@/components/marketing/SheinCouponPopupSystem"),
  { ssr: false }
);

export default function LazyMarketingWidgets() {
  return (
    <>
      <Suspense fallback={null}>
        <CustomerActivityTracker />
        <PostConfirmationOffersExperience />
      </Suspense>
      <SheinCouponPopupSystem />
    </>
  );
}
