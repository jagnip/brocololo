import { Prisma } from "@/src/generated/client";

export type IngredientType = Prisma.IngredientGetPayload<{
  include: {
    category: {
      select: {
        id: true;
        name: true;
        slug: true;
        sortOrder: true;
      };
    };
    unitConversions: {
      include: {
        unit: true;
      };
    };
  };
}>;
