// PROTOTYPE — case- and accent-insensitive contains, so "acucar" finds "Açúcar". Delete with /proto.
const fold = (value: string) => value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

export function textMatches(query: string, ...fields: (string | null | undefined)[]) {
  const q = fold(query.trim());
  if (!q) return true;
  return fields.some((field) => field != null && fold(field).includes(q));
}
