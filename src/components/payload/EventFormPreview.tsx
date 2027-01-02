"use client";

import { useEffect, useState } from "react";
import { useFormFields, useConfig } from "@payloadcms/ui";
import PayloadForm, { type FormType } from "@/components/PayloadForm";
import { idOf, type Relation } from "@/libs/form-assignment-lifecycle";

export function EventFormPreview() {
  const value = useFormFields(([fields]) => fields.subscription_form?.value);
  const formId = idOf(value as Relation);
  const { config } = useConfig();
  const [form, setForm] = useState<FormType | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    setForm(null);
    if (formId)
      fetch(`${config.routes.api}/forms/${formId}`, {
        signal: controller.signal,
      })
        .then(r => (r.ok ? (r.json() as Promise<FormType>) : null))
        .then(setForm)
        .catch(() => undefined);
    return () => controller.abort();
  }, [formId, config.routes.api]);
  if (!form) return null;
  return (
    <section>
      <h3>Application form preview / ตัวอย่างแบบฟอร์มสมัคร</h3>
      <PayloadForm
        form={form}
        preview
        onSubmit={() => Promise.resolve()}
      />
    </section>
  );
}
