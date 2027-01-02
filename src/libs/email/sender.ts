import type { ReactElement } from "react";
import { getErrorMessage } from "@/libs/utils";
import { createResendClient, getEmailFromAddress } from "./config";
import type { CreateEmailOptions, CreateEmailResponse } from "resend";

export interface EmailPayload<T extends ReactElement = ReactElement> {
  from?: string;
  to: string | string[];
  subject: string;
  react?: T;
  html?: string;
}

export type SendEmailResult<T> =
  { success: true; data: T } | { success: false; error: string };

interface SenderClient<T> {
  emails: { send: (payload: CreateEmailOptions) => Promise<T> };
}

type Logger = Pick<Console, "warn" | "info" | "error">;

export interface SendEmailDependencies<T> {
  client?: SenderClient<T> | null;
  logger?: Logger;
}

export async function sendEmail<
  T1 extends ReactElement = ReactElement,
  T2 = CreateEmailResponse,
>(
  payload: EmailPayload<T1>,
  dependencies: SendEmailDependencies<T2> = {},
): Promise<SendEmailResult<T2>> {
  const from = getEmailFromAddress(payload.from);
  const logger = dependencies.logger ?? console;
  const client = dependencies.client ?? createResendClient();

  if (!client) {
    logger.warn("RESEND_API_KEY is not set. Email not sent:", {
      to: payload.to,
      subject: payload.subject,
    });
    return { success: false, error: "RESEND_API_KEY not set" };
  }

  try {
    const data = (await client.emails.send({
      ...payload,
      from,
      react: payload.react,
      html: payload.html,
    })) as T2;

    logger.info(
      `Email sent successfully to ${typeof payload.to === "string" ? payload.to : payload.to.join(", ")}`,
      data,
    );
    return { success: true, data };
  } catch (error) {
    const message = getErrorMessage(error);
    logger.error(`Failed to send email: ${message}`);
    return { success: false, error: message };
  }
}
