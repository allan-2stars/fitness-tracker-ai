import { TopNav } from "@/components/layout/TopNav";
import { BottomNav } from "@/components/layout/BottomNav";
import { NutritionClient } from "./NutritionClient";

export default function NutritionPage() {
  return (
    <>
      <TopNav />
      <main className="pb-20 md:pb-8">
        <NutritionClient />
      </main>
      <BottomNav />
    </>
  );
}
