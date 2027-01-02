// @vitest-environment happy-dom
import type { RichMessage } from "@/components/FormMessageEditor";
import { describe, it, expect, vi, beforeAll } from "vitest";
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import PayloadForm, { type FormType } from "@/components/PayloadForm";

/**
 * PayloadForm used to re-run its prefill in a `useEffect` keyed on
 * `[user, form.fields]`. `form.fields` is a plain object/array prop that gets
 * a fresh identity on most parent re-renders, so the effect re-fired and
 * overwrote whatever the user had already typed into a prefilled field.
 *
 * Proving that needs a real render plus a real re-render with state preserved
 * across them — two independent calls would not catch it — hence the DOM
 * environment on this one file rather than repo-wide.
 */
beforeAll(() => {
  (
    globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
  ).IS_REACT_ACT_ENVIRONMENT = true;
});

describe("PayloadForm prefill", () => {
  it("does not overwrite user-typed input when form.fields gets a new-but-equal identity", async () => {
    const user = { name_english: { first_name: "Ann" } };
    const fieldsV1: NonNullable<FormType["fields"]> = [
      { blockType: "text", name: "first_name", label: "First name" },
    ];

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(
        React.createElement(PayloadForm, {
          form: { fields: fieldsV1 },
          onSubmit: vi.fn(),
          user,
        }),
      );
      await Promise.resolve();
    });

    const input = container.querySelector<HTMLInputElement>("#first_name");
    expect(input?.value).toBe("Ann"); // sanity: prefill still works

    // User types over the prefilled value.
    // eslint-disable-next-line @typescript-eslint/unbound-method
    const nativeSetter = Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      "value",
    )!.set!;
    await act(async () => {
      if (!input) return;
      nativeSetter.call(input, "Bob");
      input.dispatchEvent(new Event("input", { bubbles: true }));
      await Promise.resolve();
    });
    expect(input?.value).toBe("Bob");

    // Parent re-renders with a brand-new `fields` array identity (same
    // content) — this is what used to re-trigger the prefill effect.
    const fieldsV2: NonNullable<FormType["fields"]> = [
      { blockType: "text", name: "first_name", label: "First name" },
    ];
    expect(fieldsV2).not.toBe(fieldsV1);

    await act(async () => {
      root.render(
        React.createElement(PayloadForm, {
          form: { fields: fieldsV2 },
          onSubmit: vi.fn(),
          user,
        }),
      );
      await Promise.resolve();
    });

    expect(input?.value).toBe("Bob"); // must not be reverted to the prefilled 'Ann'
  });

  it("renders a linked confirmation after submission", async () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    const confirmationMessage = {
      root: {
        type: "root",
        version: 1,
        direction: "ltr",
        format: "",
        indent: 0,
        children: [
          {
            type: "paragraph",
            version: 1,
            direction: "ltr",
            format: "",
            indent: 0,
            textFormat: 0,
            textStyle: "",
            children: [
              {
                type: "link",
                version: 3,
                direction: "ltr",
                format: "",
                indent: 0,
                fields: {
                  linkType: "custom",
                  url: "https://example.com/details",
                },
                children: [
                  {
                    type: "text",
                    text: "Event details",
                    version: 1,
                    detail: 0,
                    format: 0,
                    mode: "normal",
                    style: "",
                  },
                ],
              },
            ],
          },
        ],
      },
    };

    await act(async () => {
      root.render(
        React.createElement(PayloadForm, {
          form: {
            fields: [] as NonNullable<FormType["fields"]>,
            confirmationMessage: confirmationMessage as RichMessage,
          },
          onSubmit: vi.fn().mockResolvedValue(undefined),
        }),
      );
      await Promise.resolve();
    });
    await act(async () => {
      container
        .querySelector("form")!
        .dispatchEvent(
          new Event("submit", { bubbles: true, cancelable: true }),
        );
      await Promise.resolve();
    });
    expect(container.querySelector("a")?.getAttribute("href")).toBe(
      "https://example.com/details",
    );
  });
});
