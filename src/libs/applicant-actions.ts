interface BatchResult {
  success?: boolean;
  error?: string;
  failedIds?: { id: number | string; error: string }[];
  lockedIds?: (number | string)[];
  mismatchedIds?: (number | string)[];
}

export function describeBatchError(body: BatchResult): string {
  return [
    body.error,
    ...(body.failedIds || []).map(row => `${row.id}: ${row.error}`),
    body.lockedIds?.length ? `Locked: ${body.lockedIds.join(", ")}` : "",
    body.mismatchedIds?.length
      ? `Wrong event: ${body.mismatchedIds.join(", ")}`
      : "",
  ]
    .filter(Boolean)
    .join(" · ");
}

export enum Decision {
  ACCEPT = "accept",
  REJECT = "reject",
  WAIT = "wait",
  REMOVE = "remove",
}

export async function requestApplicantAction(
  eventId: string,
  action: Decision,
  registrationIds: string[],
  rejectionReason = "",
) {
  const response = await fetch(`/api/events/${eventId}/applicants/batch`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, registrationIds, rejectionReason }),
  });
  const body = (await response.json()) as BatchResult;
  if (!response.ok || body.success === false)
    throw new Error(
      describeBatchError(body) || "Could not update registrations.",
    );
  return body;
}
