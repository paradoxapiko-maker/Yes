import { cookies } from "next/headers";
import Link from "next/link";
import {
  ChevronRight,
  LogIn,
  ShieldCheck,
  UserPlus,
} from "lucide-react";
import {
  CustomerServiceIcon,
  HeartAddIcon,
  ShoppingCartOrderIcon,
  UserAccountIcon,
} from "@/components/ui/CustomIcons";
import LogoutButton from "@/components/auth/LogoutButton";
import EmailPreferencesCard from "@/components/account/EmailPreferencesCard";
import { T } from "@/components/ui/T";

export const metadata = {
  title: "Mitt konto",
};

export default async function AccountPage() {
  const store = await cookies();
  const userId = store.get("shopnow_user_id")?.value;
  const email = store.get("shopnow_customer_email")?.value;
  const isLoggedIn = Boolean(userId || email);

  return (
    <main className="bg-[#f4f4f4] min-h-screen pb-24 lg:pb-14 text-[#222222]">
      <div className="max-w-[1350px] mx-auto px-3 sm:px-6 pt-4">
        {/* Brödsmula */}
        <nav
          aria-label="Brödsmula"
          className="flex items-center gap-2 text-[12px] text-[#767676] mb-4"
        >
          <Link href="/" className="hover:text-[#222222] transition-colors">
            <T k="home" />
          </Link>
          <span>/</span>
          <span className="text-[#222222]"><T k="myAccount" /></span>
        </nav>

        <div className="max-w-[680px] mx-auto space-y-3">
          {isLoggedIn ? (
            <>
              <section className="bg-white px-5 py-6 sm:px-7">
                <div className="flex items-center justify-between gap-3 pb-4 border-b border-[#e5e5e5]">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#000000] text-white">
                      <UserAccountIcon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <h1 className="text-[18px] font-bold text-[#222222]">
                        <T k="myProfile" />
                      </h1>
                      {email && (
                        <p className="truncate text-[13px] text-[#666666]">
                          {email}
                        </p>
                      )}
                    </div>
                  </div>
                  <LogoutButton />
                </div>

                <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Link
                    href="/konto"
                    className="flex items-center justify-between border border-[#e5e5e5] px-4 py-3.5 hover:border-[#000000] transition-colors"
                  >
                    <span className="flex items-center gap-2.5 text-[13px] font-semibold text-[#222222]">
                      <UserAccountIcon className="h-4 w-4" />
                      <T k="myPage" />
                    </span>
                    <ChevronRight className="h-4 w-4 text-[#999999]" />
                  </Link>
                  <Link
                    href="/orders"
                    className="flex items-center justify-between border border-[#e5e5e5] px-4 py-3.5 hover:border-[#000000] transition-colors"
                  >
                    <span className="flex items-center gap-2.5 text-[13px] font-semibold text-[#222222]">
                      <ShoppingCartOrderIcon className="h-4 w-4" />
                      <T k="myOrders" />
                    </span>
                    <ChevronRight className="h-4 w-4 text-[#999999]" />
                  </Link>
                  <Link
                    href="/wishlist"
                    className="flex items-center justify-between border border-[#e5e5e5] px-4 py-3.5 hover:border-[#000000] transition-colors"
                  >
                    <span className="flex items-center gap-2.5 text-[13px] font-semibold text-[#222222]">
                      <HeartAddIcon className="h-4 w-4" />
                      <T k="wishlist" />
                    </span>
                    <ChevronRight className="h-4 w-4 text-[#999999]" />
                  </Link>
                  <Link
                    href="/contact"
                    className="flex items-center justify-between border border-[#e5e5e5] px-4 py-3.5 hover:border-[#000000] transition-colors"
                  >
                    <span className="flex items-center gap-2.5 text-[13px] font-semibold text-[#222222]">
                      <CustomerServiceIcon className="h-4 w-4" />
                      <T k="customerService" />
                    </span>
                    <ChevronRight className="h-4 w-4 text-[#999999]" />
                  </Link>
                </div>
              </section>

              <EmailPreferencesCard />
            </>
          ) : (
            <section className="bg-white px-5 py-7 sm:px-8 sm:py-9 text-center">
              <div className="mx-auto mb-3 inline-flex items-center gap-1.5 rounded-[2px] bg-[#eff8ed] px-3 py-1 text-[12px] font-medium text-[#007d49]">
                <ShieldCheck className="h-3.5 w-3.5" strokeWidth={2.2} />
                <span><T k="dataProtected" /></span>
              </div>
              <h1 className="text-[20px] font-bold text-[#222222]">
                <T k="signInOrRegister" />
              </h1>
              <p className="mt-2 text-[13px] text-[#666666] max-w-md mx-auto">
                <T k="accountSignInPrompt" />
              </p>

              <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
                <Link
                  href="/auth/login"
                  className="inline-flex h-[46px] w-full sm:w-auto sm:min-w-[180px] items-center justify-center gap-2 bg-[#000000] px-6 text-[13px] font-bold uppercase tracking-wider text-white hover:bg-[#333333] transition-colors"
                >
                  <LogIn className="h-4 w-4" strokeWidth={2} />
                  <span><T k="signIn" /></span>
                </Link>
                <Link
                  href="/auth/register"
                  className="inline-flex h-[46px] w-full sm:w-auto sm:min-w-[180px] items-center justify-center gap-2 border border-[#000000] bg-white px-6 text-[13px] font-bold uppercase tracking-wider text-[#000000] hover:bg-[#f6f6f6] transition-colors"
                >
                  <UserPlus className="h-4 w-4" strokeWidth={2} />
                  <span><T k="createAccount" /></span>
                </Link>
              </div>
            </section>
          )}
        </div>
      </div>
    </main>
  );
}
