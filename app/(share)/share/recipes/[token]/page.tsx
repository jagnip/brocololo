import type { Metadata } from "next";
import {
  ShareRecipePageContainer,
  getShareRecipeMetadata,
} from "@/components/recipes/share/share-recipe-page-container";

type ShareRecipeRouteProps = {
  params: Promise<{ token: string }>;
};

export async function generateMetadata({ params }: ShareRecipeRouteProps): Promise<Metadata> {
  const { token } = await params;
  return getShareRecipeMetadata(token);
}

export default async function ShareRecipeRoute({ params }: ShareRecipeRouteProps) {
  const { token } = await params;
  return <ShareRecipePageContainer token={token} />;
}
