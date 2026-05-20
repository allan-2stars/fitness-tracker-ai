import { TopNav } from "@/components/layout/TopNav";
import { BottomNav } from "@/components/layout/BottomNav";
import { ProgressClient } from "./ProgressClient";

export default function ProgressPage() {
  return (
    <>
      <TopNav />
      <main className="pb-20 md:pb-8">
        <ProgressClient />
      </main>
      <BottomNav />
    </>
  );
}
