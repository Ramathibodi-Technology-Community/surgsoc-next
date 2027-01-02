import { toText } from "@/libs/utils";

export interface ConditionalRule {
  enabled?: boolean | null;
  source_field?: string | null;
  operator?:
    "equals" | "not_equals" | "contains" | "greater_than" | "less_than" | null;
  value?: string | null;
  action?: "show" | "hide" | null;
}

interface ConditionalField {
  blockType: string;
  name?: string | null;
  conditional?: ConditionalRule | null;
}

/**
 * Evaluates a conditional rule against the current form data.
 */
function evaluateCondition(
  rule: ConditionalRule,
  formData: Record<string, unknown>,
): boolean {
  if (!rule.enabled || !rule.source_field) return false;

  const fieldValue = formData[rule.source_field];

  // Handle empty values
  if (fieldValue === undefined || fieldValue === null || fieldValue === "") {
    if (rule.operator === "not_equals" && rule.value) return true;
    return false;
  }

  // Normalize values
  const strFieldValue = toText(fieldValue).toLowerCase();
  const strRuleValue = String(rule.value || "").toLowerCase();
  const numFieldValue = Number(fieldValue);
  const numRuleValue = Number(rule.value);

  switch (rule.operator) {
    case "equals":
      return strFieldValue === strRuleValue;
    case "not_equals":
      return strFieldValue !== strRuleValue;
    case "contains":
      return strFieldValue.includes(strRuleValue);
    case "greater_than":
      return (
        !isNaN(numFieldValue) &&
        !isNaN(numRuleValue) &&
        numFieldValue > numRuleValue
      );
    case "less_than":
      return (
        !isNaN(numFieldValue) &&
        !isNaN(numRuleValue) &&
        numFieldValue < numRuleValue
      );
    default:
      return false;
  }
}

/**
 * Determines which fields should be visible/hidden based on block-level conditionals.
 * Returns a Set of field names that should currently be HIDDEN.
 */
export function getHiddenFields(
  fields: ConditionalField[] | null | undefined, // Form blocks from payload
  formData: Record<string, unknown>,
): Set<string> {
  const hiddenFields = new Set<string>();

  fields?.forEach(field => {
    // If the field doesn't have a name or conditional rules, it's always shown
    const { name, conditional: rule } = field;
    if (!name || !rule?.enabled) return;

    const isMatch = evaluateCondition(rule, formData);

    if (rule.action === "show") {
      // If action is show, it's hidden UNLESS the condition matches
      if (!isMatch) {
        hiddenFields.add(name);
      }
    } else if (rule.action === "hide") {
      // If action is hide, it's hidden ONLY IF the condition matches
      if (isMatch) {
        hiddenFields.add(name);
      }
    }
  });

  return hiddenFields;
}
