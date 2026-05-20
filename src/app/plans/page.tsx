import { TopNav } from "@/components/layout/TopNav";
import { BottomNav } from "@/components/layout/BottomNav";
import { PlansClient } from "./PlansClient";

export default function PlansPage() {
  return (
    <>
      <TopNav />
      <main className="pb-20 md:pb-8">
        <PlansClient />
      </main>
      <BottomNav />
    </>
  );
}
