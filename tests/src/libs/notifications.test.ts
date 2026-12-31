import { beforeEach, describe, expect, it, vi } from "vitest";
import type { EmailPayload, sendEmail } from "@/libs/email/sender";
import type { RegistrationAcceptedEmailProps } from "@/libs/email/templates/registration-accepted";
import type { RegistrationConfirmedEmailProps } from "@/libs/email/templates/registration-confirmed";

const sendEmailMock = vi.fn<typeof sendEmail>();

vi.mock("@/libs/email/sender", () => ({ sendEmail: sendEmailMock }));

// Cold-importing @/libs/notifications pulls in the full react-email template
// graph, which can take >5s under parallel suite load. Give the tests a larger
// budget to avoid flaky timeouts.
describe("NotificationService", { timeout: 15000 }, () => {
  beforeEach(() => {
    sendEmailMock.mockReset();
    sendEmailMock.mockResolvedValue({ success: true, data: { id: "msg_1" } });
  });

  it("does not send accepted email when user has no email", async () => {
    process.env.NEXT_PUBLIC_SERVER_URL = "https://example.com";
    const { NotificationService } = await import("@/libs/notifications");

    await NotificationService.sendRegistrationAccepted({
      registration: { id: 1 },
      event: { id: 2, name: "Event", date_begin: "2026-03-08T00:00:00.000Z" },
      user: { email: null },
    });

    expect(sendEmailMock).not.toHaveBeenCalled();
  });

  it("sends accepted email with expected subject and recipient", async () => {
    process.env.NEXT_PUBLIC_SERVER_URL = "https://example.com";
    const { NotificationService } = await import("@/libs/notifications");

    await NotificationService.sendRegistrationAccepted({
      registration: { id: 99 },
      event: {
        id: 10,
        name: "Surgery Workshop",
        date_begin: "2026-03-08T00:00:00.000Z",
        location: "Hall A",
        custom_acceptance_email: "Meet at reception.",
      },
      user: {
        email: "member@example.com",
        name_english: { first_name: "Mina" },
      },
    });

    expect(sendEmailMock).toHaveBeenCalledTimes(1);
    const arg = sendEmailMock.mock.calls[0][0] as EmailPayload<
      React.ReactElement<RegistrationAcceptedEmailProps>
    >;
    expect(arg.to).toBe("member@example.com");
    expect(arg.subject).toBe("You're accepted: Surgery Workshop");
    expect(arg.react?.props.message).toBe("Meet at reception.");
    expect(arg.react?.props.requiresLoa).toBe(false);
  });
});

it("links confirmed recipients to their event joining instructions", async () => {
  process.env.NEXT_PUBLIC_SERVER_URL = "https://example.com";
  const { NotificationService } = await import("@/libs/notifications");
  sendEmailMock.mockClear();
  await NotificationService.sendRegistrationConfirmed({
    registration: { id: 4 },
    event: { id: 10, name: "Workshop", date_begin: "2026-10-01T08:00:00Z" },
    user: { email: "member@example.com" },
  });
  const arg = sendEmailMock.mock.calls[0][0] as EmailPayload<
    React.ReactElement<RegistrationConfirmedEmailProps>
  >;
  expect(arg.react?.props.detailsUrl).toBe("https://example.com/events/10");
});
