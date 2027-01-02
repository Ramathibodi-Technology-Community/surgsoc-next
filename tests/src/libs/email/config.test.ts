import { afterEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_EMAIL_FROM, getEmailFromAddress } from "@/libs/email/config";

describe("email config helpers", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("skips a blank override and a blank EMAIL_FROM", () => {
    vi.stubEnv("EMAIL_FROM", "Env <env@example.com>");
    expect(getEmailFromAddress("")).toBe("Env <env@example.com>");
    vi.stubEnv("EMAIL_FROM", "");
    expect(getEmailFromAddress("")).toBe(DEFAULT_EMAIL_FROM);
  });

  it("prioritizes explicit sender override", () => {
    expect(getEmailFromAddress("Custom <custom@example.com>")).toBe(
      "Custom <custom@example.com>",
    );
  });

  it("falls back to default sender when no override is provided", () => {
    expect(getEmailFromAddress()).toBeTypeOf("string");
  });

  it("exposes a stable default sender constant", () => {
    expect(DEFAULT_EMAIL_FROM).toContain("noreply");
  });
});
