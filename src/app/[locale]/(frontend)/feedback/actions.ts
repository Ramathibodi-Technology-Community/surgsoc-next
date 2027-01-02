"use server";

import { formText } from "@/libs/utils";
import { getPayload } from "payload";
import config from "@payload-config";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

export async function submitFeedbackRequest(formData: FormData) {
  const payload = await getPayload({ config });
  const { user } = await payload.auth({ headers: await headers() });

  if (!user) {
    redirect("/login");
  }

  const type = formText(formData, "type") || "feature";
  const title = formText(formData, "title").trim();
  const description = formText(formData, "description").trim();

  if (!title || !description) {
    return;
  }

  await (payload as any).create({
    collection: "feature-requests",
    data: {
      type: type === "bug" ? "bug" : "feature",
      title,
      description,
      submitted_by: user.id,
    },
    overrideAccess: true,
  });

  return;
}
