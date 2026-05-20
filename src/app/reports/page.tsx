import { TopNav } from "@/components/layout/TopNav";
import { BottomNav } from "@/components/layout/BottomNav";
import { ReportsClient } from "./ReportsClient";

export default function ReportsPage() {
  return (
    <>
      <TopNav />
      <main className="pb-20 md:pb-8">
        <ReportsClient />
      </main>
      <BottomNav />
    </>
  );
}
