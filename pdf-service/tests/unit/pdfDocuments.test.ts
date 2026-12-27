import { describe, expect, it } from "vitest";
import {
  buildRecipePdf,
  buildShoppingListPdf,
  mergeIngredients,
  type IngredientInput,
  type RecipeInput,
} from "../../src/business/pdfDocuments";

// Real unit tests: these functions use no database, so nothing is mocked

// A recipe with only what mergeIngredients needs
function recipeWith(ingredients: IngredientInput[]): RecipeInput {
  return { title: "Test recipe", ingredients };
}

describe("mergeIngredients", () => {
  it("adds the quantities of the same ingredient with the same unit", () => {
    const items = mergeIngredients([
      recipeWith([{ name: "sugar", quantity: 50, unit: "g" }]),
      recipeWith([{ name: "sugar", quantity: 150, unit: "g" }]),
    ]);

    expect(items).toEqual([{ name: "sugar", quantity: 200, unit: "g" }]);
  });

  it("ignores upper case and spaces in the name", () => {
    const items = mergeIngredients([
      recipeWith([{ name: "Sugar", quantity: 50, unit: "g" }]),
      recipeWith([{ name: " sugar", quantity: 150, unit: "g" }]),
    ]);

    // The first spelling is kept
    expect(items).toEqual([{ name: "Sugar", quantity: 200, unit: "g" }]);
  });

  it("keeps two lines when the units are different", () => {
    const items = mergeIngredients([
      recipeWith([{ name: "flour", quantity: 250, unit: "g" }]),
      recipeWith([{ name: "flour", quantity: 1, unit: "kg" }]),
    ]);

    expect(items).toEqual([
      { name: "flour", quantity: 250, unit: "g" },
      { name: "flour", quantity: 1, unit: "kg" },
    ]);
  });

  it("keeps null when both quantities are null", () => {
    const items = mergeIngredients([
      recipeWith([{ name: "salt", quantity: null, unit: null }]),
      recipeWith([{ name: "salt", quantity: null, unit: null }]),
    ]);

    expect(items).toEqual([{ name: "salt", quantity: null, unit: null }]);
  });
});

// Every PDF file starts with the 4 characters "%PDF"
describe("building the PDF files", () => {
  const recipes: RecipeInput[] = [
    {
      title: "Pancakes",
      servings: 4,
      prepTimeMinutes: 20,
      instructions: "Mix everything and bake.",
      ingredients: [{ name: "flour", quantity: 250, unit: "g" }],
    },
    {
      title: "Chocolate cake",
      ingredients: [{ name: "salt", quantity: null, unit: null }],
    },
  ];

  it("buildShoppingListPdf gives a PDF", async () => {
    const pdf = await buildShoppingListPdf(recipes);

    expect(pdf.subarray(0, 4).toString()).toBe("%PDF");
  });

  it("buildRecipePdf gives a PDF", async () => {
    const pdf = await buildRecipePdf(recipes);

    expect(pdf.subarray(0, 4).toString()).toBe("%PDF");
  });
});
