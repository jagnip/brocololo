import { Prisma } from "@/src/generated/client";

export type RecipeType = Prisma.RecipeGetPayload<{
  include: {
    categories: {
      select: {
        id: true;
        slug: true;
        name: true;
        type: true;
      };
    };
    ingredientGroups: {
      orderBy: {
        position: "asc";
      };
    };
    ingredients: {
      orderBy: [
        {
          position: "asc";
        },
        {
          id: "asc";
        },
      ];
      include: {
        group: true;
        memberAdjustments: {
          select: {
            familyMemberId: true;
            kind: true;
            ingredientId: true;
            amount: true;
            unitId: true;
            additionalInfo: true;
          };
        };
        ingredient: {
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
                unit: {
                  select: {
                    id: true;
                    name: true;
                  };
                };
              };
            };
          };
        };
        unit: true;
      };
    };
    instructions: {
      orderBy: {
        position: "asc";
      };
      include: {
        ingredients: {
          include: {
            recipeIngredient: {
              include: {
                  memberAdjustments: {
                    select: {
                      familyMemberId: true;
                      kind: true;
                      ingredientId: true;
                      amount: true;
                      unitId: true;
                      additionalInfo: true;
                    };
                  };
                ingredient: {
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
                        unit: {
                          select: {
                            id: true;
                            name: true;
                          };
                        };
                      };
                    };
                  };
                };
                unit: true;
              };
            };
          };
        };
      };
    };
    images: true;
    audienceMembers: {
      select: {
        familyMemberId: true;
      };
    };
    memberPortions: true;
    memberPreferences: {
      select: {
        familyMemberId: true;
        preference: true;
      };
    };
  };
}>;
