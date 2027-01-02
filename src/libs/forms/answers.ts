import { toText } from "@/libs/utils";

export interface AnswerField {
  name: string;
  label: string;
}
export interface AnswerRow {
  field: string;
  value?: unknown;
}

/** Stored answers are strings; multi-choice and ranking arrive as JSON arrays. */
export function formatAnswer(value: unknown): string {
  if (value == null || value === "") return "—";
  const text = toText(value);
  if (text.startsWith("[")) {
    try {
      const parsed: unknown = JSON.parse(text);
      if (Array.isArray(parsed)) return parsed.join(", ");
    } catch {
      /* plain text that happens to start with [ */
    }
  }
  return text;
}

interface NamedField {
  name?: string;
  label?: string | null;
  blockType?: string;
}

/** The columns a form contributes: every named question except text blocks, in form order. */
export function answerFields(
  form: { fields?: unknown } | null | undefined,
): AnswerField[] {
  return ((form?.fields ?? []) as NamedField[]).flatMap(field =>
    field.name && field.blockType !== "message"
      ? [{ name: field.name, label: field.label || field.name }]
      : [],
  );
}

export const answerOf = (rows: AnswerRow[] | null | undefined, name: string) =>
  formatAnswer(rows?.find(row => row.field === name)?.value);
