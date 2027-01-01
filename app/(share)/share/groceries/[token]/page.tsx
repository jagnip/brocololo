import type { Metadata } from "next";
import {
  ShareGroceriesPageContainer,
  getShareGroceriesMetadata,
} from "@/components/groceries/share/share-groceries-page-container";

type ShareGroceriesRouteProps = {
  params: Promise<{ token: string }>;
};

export async function generateMetadata({ params }: ShareGroceriesRouteProps): Promise<Metadata> {
  const { token } = await params;
  return getShareGroceriesMetadata(token);
}

export default async function ShareGroceriesPage({ params }: ShareGroceriesRouteProps) {
  const { token } = await params;
  return <ShareGroceriesPageContainer token={token} />;
}
