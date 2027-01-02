import { describe, expect, it } from "vitest";
import { sessionRegistration } from "@/libs/event-application";
import { Event } from "@/__generated__/payload-types";

const day = <T extends Partial<Event>>(extra?: T) =>
  ({
    id: 2,
    date_begin: "2999-01-02T09:00:00Z",
    date_end: "2999-01-02T17:00:00Z",
    ...extra,
  }) as Pick<Event, "id" | "date_begin" | "date_end"> & T;
const group = <T extends Partial<Event>>(extra?: T) =>
  ({ id: 1, event_structure: "multi_day", ...extra }) as Pick<
    Event,
    "id" | "event_structure"
  > &
    T;

describe("sessionRegistration", () => {
  it("is open when neither the group nor the session is closed", () => {
    expect(sessionRegistration(day(), group()).isOpen).toBe(true);
  });

  it("closes every session when the group is switched closed", () => {
    expect(
      sessionRegistration(day(), group({ status_override: "closed" })).isOpen,
    ).toBe(false);
  });

  it("closes every session when the group has its registration-closed flag set", () => {
    expect(
      sessionRegistration(day(), group({ is_registration_closed: true }))
        .isOpen,
    ).toBe(false);
  });

  it("lets a group forced open lift its own closed flag", () => {
    expect(
      sessionRegistration(
        day(),
        group({ is_registration_closed: true, status_override: "open" }),
      ).isOpen,
    ).toBe(true);
  });

  it("honours a closed flag on the session itself", () => {
    expect(
      sessionRegistration(day({ is_registration_closed: true }), group())
        .isOpen,
    ).toBe(false);
  });
});
