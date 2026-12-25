import { redirect } from "next/navigation";
import { ROUTES } from "@/lib/constants";

type PageProps = {
  params: Promise<{ ingredient: string }>;
};

export default async function EditIngredientPage({ params }: PageProps) {
  const { ingredient: ingredientSlug } = await params;

  redirect(ROUTES.ingredientEdit(ingredientSlug));
}
