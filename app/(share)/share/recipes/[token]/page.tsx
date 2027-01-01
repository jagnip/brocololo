import type { Metadata } from "next";
import { ShareRecipePageContainer } from "@/components/recipes/share/share-recipe-page-container";

// The link is the only protection, so keep it out of search results and Referer headers.
export const metadata: Metadata = {
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default async function ShareRecipeRoute({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  return <ShareRecipePageContainer token={token} />;
}
