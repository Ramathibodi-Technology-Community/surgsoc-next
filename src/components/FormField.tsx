"use client";

import { toText } from "@/libs/utils";
import { DatePicker } from "@/components/ui/date-time-picker";
import React from "react";
import type { User } from "@/__generated__/payload-types";
import RadioGroupField from "./FormFields/RadioGroupField";
import CheckboxGroupField from "./FormFields/CheckboxGroupField";
import SliderField from "./FormFields/SliderField";
import RankingField from "./FormFields/RankingField";
import UserProfileField from "./FormFields/UserProfileField";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { RichText } from "@payloadcms/richtext-lexical/react";

/** Extended form field with all block-type-specific properties */
interface ExtendedFormField {
  name?: string | null;
  label?: string | null;
  required?: boolean | null;
  blockType: string;
  // Standard options (select, radio, checkboxGroup)
  options?: { label: string; value: string }[] | null;
  // checkboxGroup
  minSelect?: number | null;
  maxSelect?: number | null;
  // slider
  variant?: "rating" | "stars" | "slider" | null;
  min?: number | null;
  max?: number | null;
  step?: number | null;
  showLabels?: boolean | null;
  minLabel?: string | null;
  maxLabel?: string | null;
  // radio
  layout?: "vertical" | "horizontal" | null;
  // userProfile
  profileField?: string | null;
  readOnly?: boolean | null;
  // message (static richText, no input)
  message?: unknown;
  // legacy backward-compat marker on text/number/textarea blocks
  fieldMetadata?: { type?: string };
}

interface Props {
  field: ExtendedFormField;
  value: unknown;
  onChange: (value: unknown) => void;
  user?: Partial<User> | null;
  /** Localised instruction for ranking fields; passed in so this stays hook-free. */
  rankingHint?: string;
}

export default function FormField({
  field,
  value,
  onChange,
  user,
  rankingHint,
}: Props) {
  const fieldName = field.name || "";
  const label = field.label || fieldName;
  const required = field.required ?? undefined;
  const text = toText(value);

  switch (field.blockType) {
    // ── New first-class block types ─────────────────────────────────────
    case "radio":
      return (
        <RadioGroupField
          label={label}
          options={field.options ?? []}
          layout={field.layout ?? undefined}
          value={value as string | undefined}
          onChange={onChange}
          required={required}
        />
      );

    case "checkboxGroup":
      return (
        <CheckboxGroupField
          label={label}
          options={field.options ?? []}
          minSelect={field.minSelect ?? undefined}
          maxSelect={field.maxSelect ?? undefined}
          value={value as string[] | undefined}
          onChange={onChange}
          required={required}
        />
      );

    case "slider":
      return (
        <SliderField
          label={label}
          variant={field.variant ?? undefined}
          min={field.min ?? undefined}
          max={field.max ?? undefined}
          step={field.step ?? undefined}
          showLabels={field.showLabels ?? undefined}
          minLabel={field.minLabel ?? undefined}
          maxLabel={field.maxLabel ?? undefined}
          value={value as number | undefined}
          onChange={onChange}
          required={required}
        />
      );

    case "ranking":
      return (
        <RankingField
          label={label}
          options={field.options?.map(o => o.value) ?? []}
          labels={Object.fromEntries(
            (field.options ?? []).map(option => [option.value, option.label]),
          )}
          value={value as string[] | undefined}
          onChange={onChange}
          required={required}
          hint={rankingHint}
        />
      );

    case "userProfile":
      return (
        <UserProfileField
          label={label}
          profileField={field.profileField || ""}
          readOnly={field.readOnly ?? undefined}
          value={value as string | undefined}
          onChange={onChange}
          required={required}
          user={user}
        />
      );

    // ── Standard block types ────────────────────────────────────────────
    case "number":
      // Backward compat: old forms stored rating as number + fieldMetadata
      if (field.fieldMetadata?.type === "rating") {
        return (
          <SliderField
            label={label}
            variant="rating"
            min={1}
            max={5}
            value={value as number | undefined}
            onChange={onChange}
            required={required}
          />
        );
      }
      return (
        <div className="space-y-2">
          <Label htmlFor={fieldName}>
            {label} {required && <span className="text-destructive">*</span>}
          </Label>
          <Input
            type="number"
            id={fieldName}
            name={fieldName}
            required={required}
            value={text}
            onChange={e => onChange(e.target.value)}
          />
        </div>
      );

    case "text":
      return (
        <div className="space-y-2">
          <Label htmlFor={fieldName}>
            {label} {required && <span className="text-destructive">*</span>}
          </Label>
          <Input
            type="text"
            id={fieldName}
            name={fieldName}
            required={required}
            value={text}
            onChange={e => onChange(e.target.value)}
          />
        </div>
      );

    case "textarea":
      // Backward compat: ranking via heuristic
      if (
        field.fieldMetadata?.type === "ranking" ||
        fieldName.includes("ranking")
      ) {
        return (
          <RankingField
            label={label}
            options={[]}
            value={value as string[] | undefined}
            onChange={onChange}
            required={required}
            hint={rankingHint}
          />
        );
      }
      return (
        <div className="space-y-2">
          <Label htmlFor={fieldName}>
            {label} {required && <span className="text-destructive">*</span>}
          </Label>
          <Textarea
            id={fieldName}
            name={fieldName}
            required={required}
            value={text}
            onChange={e => onChange(e.target.value)}
            rows={4}
          />
        </div>
      );

    case "email":
      return (
        <div className="space-y-2">
          <Label htmlFor={fieldName}>
            {label} {required && <span className="text-destructive">*</span>}
          </Label>
          <Input
            type="email"
            id={fieldName}
            name={fieldName}
            required={required}
            value={text}
            onChange={e => onChange(e.target.value)}
          />
        </div>
      );

    case "select":
      return (
        <div className="space-y-2">
          <Label htmlFor={fieldName}>
            {label} {required && <span className="text-destructive">*</span>}
          </Label>
          <Select
            name={fieldName}
            value={text}
            onValueChange={onChange}
            required={required}>
            <SelectTrigger id={fieldName}>
              <SelectValue placeholder="Select an option" />
            </SelectTrigger>
            <SelectContent>
              {field.options?.map(opt => (
                <SelectItem
                  key={opt.value}
                  value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      );

    case "checkbox":
      return (
        <div className="flex items-center space-x-2">
          <Checkbox
            id={fieldName}
            name={fieldName}
            required={required}
            checked={Boolean(value)}
            onCheckedChange={checked => onChange(checked)}
          />
          <Label
            htmlFor={fieldName}
            className="font-normal cursor-pointer">
            {label} {required && <span className="text-destructive">*</span>}
          </Label>
        </div>
      );

    case "date":
      return (
        <div className="space-y-2">
          <Label htmlFor={fieldName}>
            {label} {required && <span className="text-destructive">*</span>}
          </Label>
          <DatePicker
            id={fieldName}
            name={fieldName}
            required={required}
            value={text}
            onChange={onChange}
          />
        </div>
      );

    // Static content, no input — the editor's richText renders as-is.
    case "message":
      return field.message ? (
        <RichText
          className="text-muted-foreground"
          data={field.message as React.ComponentProps<typeof RichText>["data"]}
        />
      ) : null;

    default:
      return null;
  }
}
