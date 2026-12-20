import type { Metadata } from "next";
import AccountForms from "@/components/account/AccountForms";
import "./sign-in.css";
export const metadata: Metadata = {
  title: "Sign In | RestGro",
  robots: { index: false, follow: true },
};
export default function Page() {
  return (
    <main className="rg-account">
      <AccountForms />
    </main>
  );
}
