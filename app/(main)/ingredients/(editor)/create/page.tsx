import { redirect } from "next/navigation";
import { ROUTES } from "@/lib/constants";

export default function CreateIngredientPage() {
  redirect(ROUTES.ingredientCreate);
}
