const ruPluralRules = new Intl.PluralRules("ru");

/**
 * Returns the Russian grammatical noun form for `n`.
 * Example: ruPlural(40, ["работа", "работы", "работ"]) -> "работ"
 */
export function ruPlural(
  n: number,
  forms: readonly [one: string, few: string, many: string],
): string {
  const rule = ruPluralRules.select(Math.abs(Math.trunc(n)));
  if (rule === "one") return forms[0];
  if (rule === "few") return forms[1];
  return forms[2];
}

export function formatWorksCount(n: number): string {
  return `${n} ${ruPlural(n, ["работа", "работы", "работ"])}`;
}

export function formatPositionsCount(n: number): string {
  return `${n} ${ruPlural(n, ["позиция", "позиции", "позиций"])}`;
}
