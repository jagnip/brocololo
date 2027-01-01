import "server-only";
import { readdir } from "node:fs/promises";
import path from "node:path";

const ICON_DIR = path.join(process.cwd(), "public/icons/ingredients");

/** Ingredient icon names for the landing page stamp trail. Empty if the folder can't be read. */
export async function getLandingIcons(): Promise<string[]> {
  try {
    const files = await readdir(ICON_DIR);
    return files
      .filter((file) => file.endsWith(".svg") && file !== "fallback.svg")
      .map((file) => file.slice(0, -".svg".length));
  } catch (error) {
    console.error("[landing] couldn't read ingredient icons", error);
    return [];
  }
}
