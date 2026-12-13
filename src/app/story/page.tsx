import type { Metadata } from "next";
import StoryVoyage from "@/components/StoryVoyage";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: `The Nyro story · ${site.name}`,
  description: "A Nyro tells you who Nyro is, then flies you through the four worlds of the route. Then claim your spot.",
};

export default function StoryPage() {
  return (
    <main className="h-svh overflow-hidden">
      <StoryVoyage />
    </main>
  );
}
