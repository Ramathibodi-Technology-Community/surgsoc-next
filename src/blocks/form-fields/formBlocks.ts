import type { Block } from "payload";
import { fields as defaultFormFields } from "@payloadcms/plugin-form-builder";
import type { FieldConfig } from "@payloadcms/plugin-form-builder/types";
import { SliderBlock } from "./SliderBlock";
import { RankingBlock } from "./RankingBlock";
import { CheckboxGroupBlock } from "./CheckboxGroupBlock";
import { UserProfileBlock } from "./UserProfileBlock";
import { conditionalGroup } from "./conditionalGroup";

// The plugin deep-merges our per-field config over its default block with
// `arrayMerge: (_, source) => source`, so a bare `{ fields: [conditionalGroup] }`
// WIPES the block's own name/label/required/options fields. Spread them back in.
const withConditional = (slug: keyof typeof defaultFormFields) =>
  ({
    fields: [...(defaultFormFields[slug] as Block).fields, conditionalGroup],
  }) satisfies FieldConfig;

/**
 * Every block type the form builder offers (`false` turns a default one off).
 * Lives outside payload.config.ts so tests can import it without booting Payload.
 */
export const formBlocks = {
  // Vanilla fields — add conditionalGroup to each so conditional logic works on all types
  text: withConditional("text"),
  textarea: withConditional("textarea"),
  select: withConditional("select"),
  radio: withConditional("radio"),
  number: withConditional("number"),
  email: withConditional("email"),
  checkbox: withConditional("checkbox"),
  date: withConditional("date"),
  message: withConditional("message"),
  state: false,
  country: false,
  payment: false,
  // Custom blocks (already include conditionalGroup internally)
  slider: SliderBlock,
  ranking: RankingBlock,
  checkboxGroup: CheckboxGroupBlock,
  userProfile: UserProfileBlock,
};
