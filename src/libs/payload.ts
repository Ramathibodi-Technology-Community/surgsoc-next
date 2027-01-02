import type { CollectionSlug, RequiredDataFromCollectionSlug } from "payload";

/**
 * The `data` of a `payload.create`. For casting input that is assembled at
 * runtime, which Payload's own field validation still checks on save.
 */
export type NewDoc<T extends CollectionSlug> =
  RequiredDataFromCollectionSlug<T>;
