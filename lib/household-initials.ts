type Person = { id: string; name: string };

const SUFFIXES = new Set(["jr", "jr.", "sr", "sr.", "ii", "iii", "iv"]);
const segmenter =
  typeof Intl !== "undefined" && "Segmenter" in Intl
    ? new Intl.Segmenter(undefined, { granularity: "grapheme" })
    : null;
const graphemes = (word: string) =>
  segmenter ? Array.from(segmenter.segment(word), (part) => part.segment) : Array.from(word);

/**
 * Household-wide avatar initials by person ID: the first letter, widened to first + last word
 * when two people share a first letter. Grapheme-safe, so emoji and non-Latin names stay intact.
 */
export function householdInitials(people: Person[]) {
  const unique = new Map(people.map((person) => [person.id, person]));
  const parts = (name: string) =>
    name
      .trim()
      .split(/\s+/)
      .filter((word) => word && !SUFFIXES.has(word.toLowerCase()));
  const first = (name: string) => (graphemes(parts(name)[0] ?? "?")[0] ?? "?").toUpperCase();
  const counts = new Map<string, number>();
  for (const person of unique.values()) counts.set(first(person.name), (counts.get(first(person.name)) ?? 0) + 1);
  return new Map(
    Array.from(unique.values(), (person) => {
      const words = parts(person.name);
      const letter = first(person.name);
      const two =
        words.length > 1
          ? `${graphemes(words[0])[0] ?? ""}${graphemes(words[words.length - 1])[0] ?? ""}`
          : graphemes(words[0] ?? "?").slice(0, 2).join("");
      return [person.id, (counts.get(letter) ?? 0) > 1 ? two.toUpperCase() : letter];
    }),
  );
}
