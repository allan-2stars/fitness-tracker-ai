import { TopNav } from "@/components/layout/TopNav";
import { BottomNav } from "@/components/layout/BottomNav";
import { WorkoutClient } from "./WorkoutClient";

export default function WorkoutPage() {
  return (
    <>
      <TopNav />
      <main className="pb-20 md:pb-8">
        <WorkoutClient />
      </main>
      <BottomNav />
    </>
  );
}
