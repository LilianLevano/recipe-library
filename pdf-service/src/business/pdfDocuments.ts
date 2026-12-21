import PDFDocument from "pdfkit";

// One ingredient, as the client sends it
export type IngredientInput = {
  name: string;
  quantity: number | null;
  unit: string | null;
};

// Everything the PDF needs about one recipe: we do not know the recipe-service
export type RecipeInput = {
  title: string;
  servings?: number;
  prepTimeMinutes?: number;
  instructions?: string;
  ingredients: IngredientInput[];
};

// One line of the shopping list, after merging
export type ShoppingItem = {
  name: string;
  quantity: number | null;
  unit: string | null;
};

// pdfkit does not give the PDF in one piece: it sends it in small chunks
// while it writes. This collects them and gives back one buffer at the end
function pdfToBuffer(doc: PDFKit.PDFDocument): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];

    doc.on("data", (chunck: Buffer) => {
      chunks.push(chunck);
    });

    doc.on("end", () => {
      const pdf = Buffer.concat(chunks);
      resolve(pdf);
    });

    doc.on("error", (error: Error) => {
      reject(error);
    });
  });
}

// "200 g suger"
function formatItem(item: ShoppingItem): string {
  let text = item.name;

  if (item.unit !== null) {
    text = item.unit + " " + text;
  }

  if (item.quantity !== null) {
    text = item.quantity + " " + text;
  }

  return text;
}

// Same name (case and spaces ignored) AND same unit: one line, quantities ades
// No unit conversion: 200 g and 1 kg stay two lines
export function mergeIngredients(recipes: RecipeInput[]): ShoppingItem[] {
  const items: ShoppingItem[] = [];

  for (const recipe of recipes) {
    for (const ingredient of recipe.ingredients) {
      const name = ingredient.name.trim().toLowerCase();

      const sameItem = items.find(
        (item) =>
          item.name.trim().toLowerCase() === name &&
          item.unit === ingredient.unit,
      );

      if (sameItem === undefined) {
        items.push({
          name: ingredient.name.trim(),
          quantity: ingredient.quantity,
          unit: ingredient.unit,
        });
        continue;
      }

      if (ingredient.quantity === null) {
        continue;
      }

      if (sameItem.quantity === null) {
        sameItem.quantity = ingredient.quantity;
        continue;
      }

      sameItem.quantity = sameItem.quantity + ingredient.quantity;
    }
  }

  return items;
}

// One page per recipe
export async function buildRecipePdf(recipes: RecipeInput[]): Promise<Buffer> {
  const doc = new PDFDocument();

  const pdfReady = pdfToBuffer(doc);

  let isFirstRecipe = true;

  for (const recipe of recipes) {
    if (!isFirstRecipe) {
      doc.addPage();
    }
    isFirstRecipe = false;

    doc.fontSize(20).text(recipe.title);
    doc.moveDown(0.5);

    doc.fontSize(12);

    if (recipe.servings !== undefined) {
      doc.text(`Porties: ${recipe.servings}`);
    }
    if (recipe.prepTimeMinutes !== undefined) {
      doc.text(`Bereidingstijd: ${recipe.prepTimeMinutes} min.`);
    }

    doc.moveDown();
    doc.fontSize(14).text("Ingrediënten");
    doc.fontSize(12);

    const lines: string[] = [];
    for (const ingredient of recipe.ingredients) {
      lines.push(formatItem(ingredient));
    }

    doc.list(lines);

    if (recipe.instructions !== undefined) {
      doc.moveDown();
      doc.fontSize(14).text("Bereiding:");
      doc.fontSize(12).text(recipe.instructions);
    }
  }

  doc.end();

  const pdf = await pdfReady;
  return pdf;
}

// One page: which recipes, then the merged list
export async function buildShoppingListPdf(
  recipes: RecipeInput[],
): Promise<Buffer> {
  const doc = new PDFDocument();
  const pdfReady = pdfToBuffer(doc);

  doc.fontSize(20).text("Boodschappenlijst");
  doc.moveDown();

  doc.fontSize(12).text("Voor de recepten:");
  const titles: string[] = [];

  for (const recipe of recipes) {
    titles.push(recipe.title);
  }
  doc.list(titles);
  doc.moveDown();

  const items = mergeIngredients(recipes);
  const lines: string[] = [];
  for (const item of items) {
    lines.push(formatItem(item));
  }
  doc.list(lines);

  doc.end();

  const pdf = await pdfReady;
  return pdf;
}
