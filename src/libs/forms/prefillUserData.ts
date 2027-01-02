import type { User } from "@/__generated__/payload-types";

export interface FieldMapping {
  formFieldName: string;
  userFieldPath: string; // e.g., "name_english.first_name", "academic.student_id"
}

const DEFAULT_MAPPINGS: FieldMapping[] = [
  { formFieldName: "first_name", userFieldPath: "name_english.first_name" },
  { formFieldName: "name", userFieldPath: "name_english.first_name" }, // Common variation
  { formFieldName: "last_name", userFieldPath: "name_english.last_name" },
  { formFieldName: "surname", userFieldPath: "name_english.last_name" }, // Common variation
  { formFieldName: "nickname", userFieldPath: "name_english.nickname" },
  { formFieldName: "email", userFieldPath: "email" },
  { formFieldName: "student_id", userFieldPath: "academic.student_id" },
  { formFieldName: "year", userFieldPath: "academic.year" },
  { formFieldName: "phone", userFieldPath: "contact.phone_number" },
  { formFieldName: "phone_number", userFieldPath: "contact.phone_number" }, // Common variation
  { formFieldName: "line_id", userFieldPath: "contact.line_id" },
];

export function getNestedValue(obj: unknown, path: string): string | undefined {
  if (!obj || !path) return undefined;

  const value: unknown = path
    .split(".")
    .reduce<unknown>(
      (current, key) =>
        (current as Record<string, unknown> | null | undefined)?.[key],
      obj,
    );
  if (value && typeof value === "object" && "id" in value) {
    return (
      ("label" in value && (value.label as string)) ||
      ("label_th" in value && (value.label_th as string)) ||
      ("slug" in value && (value.slug as string)) ||
      String(value.id)
    );
  }
  return value as string | undefined;
}

/** The parts of a form block that prefilling reads. */
export interface PrefillField {
  name?: string | null;
  blockType: string;
  defaultValue?: unknown;
  options?: { label: string; value: string }[] | null;
  variant?: string | null;
  min?: number | null;
  profileField?: string | null;
}

export function prefillFormData(
  user: Partial<User> | null | undefined,
  formFields: PrefillField[] | null | undefined, // This would be the fields array from Form block
  customMappings: FieldMapping[] = [],
): Record<string, unknown> {
  const mappings = [...DEFAULT_MAPPINGS, ...customMappings];
  const prefilled: Record<string, unknown> = {};

  if (!formFields) return prefilled;

  formFields.forEach(field => {
    // Only prefill if field has a name property
    if (!field.name) return;
    if (field.defaultValue != null) prefilled[field.name] = field.defaultValue;
    else if (field.blockType === "ranking")
      prefilled[field.name] = (field.options ?? []).map(option => option.value);
    else if (field.blockType === "slider" && field.variant === "slider")
      prefilled[field.name] = field.min ?? 1;

    const mapping =
      field.blockType === "userProfile"
        ? { userFieldPath: field.profileField ?? "" }
        : mappings.find(m => m.formFieldName === field.name);
    if (mapping) {
      let value = getNestedValue(user, mapping.userFieldPath);
      if (mapping.userFieldPath === "academic.year" && value != null) {
        if (field.blockType === "number") {
          // An unpopulated relationship is a bare tag id; its digits are not the year.
          value =
            typeof user?.academic?.year === "object"
              ? /\d+/.exec(String(value))?.[0]
              : undefined;
        } else if (field.blockType === "select") {
          const year = user?.academic?.year;
          const candidates =
            typeof year === "object" && year
              ? [year.slug, year.label, year.label_th, String(year.id)]
              : [String(year)];
          value = field.options?.find(
            option =>
              candidates.includes(option.value) ||
              candidates.includes(option.label),
          )?.value;
        }
      }
      if (value !== undefined && value !== null) {
        prefilled[field.name] = value;
      }
    }
  });

  return prefilled;
}
