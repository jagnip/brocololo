import { ShareRecipePageContainer } from "@/components/recipes/share/share-recipe-page-container";

export default async function ShareRecipeRoute({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  return <ShareRecipePageContainer token={token} />;
}
