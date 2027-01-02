// @vitest-environment happy-dom
import { beforeAll, expect, it, vi } from "vitest";
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import FormMessageEditor, {
  emptyMessage,
  type RichMessage,
} from "@/components/FormMessageEditor";

beforeAll(() => {
  (
    globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
  ).IS_REACT_ACT_ENVIRONMENT = true;
});

// RichText renders nothing for an empty message, and text typed beside its
// empty wrapper used to be dropped on save.
it.each([
  ["no value", null],
  ["an empty message", emptyMessage],
] as const)("keeps text typed into %s", async (_, value) => {
  const onChange = vi.fn<(value: RichMessage) => void>();
  const container = document.createElement("div");
  await act(async () => {
    createRoot(container).render(
      React.createElement(FormMessageEditor, { value, onChange }),
    );
    await Promise.resolve();
  });
  const paragraph = container.querySelector("[contenteditable] p")!;
  paragraph.textContent = "Back next term";
  await act(async () => {
    paragraph.dispatchEvent(new Event("input", { bubbles: true }));
    await Promise.resolve();
  });
  expect(JSON.stringify(onChange.mock.lastCall)).toContain("Back next term");
});
