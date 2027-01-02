import { publicEventWhere } from "../libs/event-workflow";
import { validateEvent, preventEventDeletion } from "../libs/event-validation";

import {
  CollectionAfterChangeHook,
  CollectionBeforeChangeHook,
  CollectionConfig,
  Where,
} from "payload";
import { canAssignForms, hasPermission } from "../libs/permissions";
import {
  AssignmentSource,
  idOf,
  reconcileEventReflection,
} from "../libs/form-assignment-lifecycle";
import { tagsOfKind } from "../libs/tags";
import { Event, User } from "@/__generated__/payload-types";
import { isSampleField } from "@/libs/sample-data";

export const Events: CollectionConfig<"events"> = {
  slug: "events",
  admin: {
    useAsTitle: "name",
    group: "Management",
    components: {
      beforeListTable: [
        "@/components/payload/CollectionImportLink#CollectionImportLink",
      ],
      views: {
        edit: {
          applicants: {
            path: "/applicants",
            Component:
              "@/components/payload/EventApplicantsTab#EventApplicantsTab",
            tab: { label: "Applicants", href: "/applicants", order: 200 },
          },
        },
      },
    },
  },
  access: {
    read: ({ req: { user } }) => {
      if (user && hasPermission(user, "manage_events")) return true;
      return publicEventWhere;
    },
    create: ({ req: { user } }) => {
      if (!user) return false;
      return hasPermission(user, "manage_events");
    },
    update: ({ req: { user } }) => {
      if (!user) return false;
      if (hasPermission(user, "manage_events")) return true;
      // Event owners can update their own events
      return {
        or: [
          { owner: { equals: user.id } },
          { "parent_event.owner": { equals: user.id } },
        ] as const,
      };
    },
    delete: ({ req: { user } }) => {
      if (!user) return false;
      if (hasPermission(user, "manage_events")) return true;
      return {
        or: [
          { owner: { equals: user.id } },
          { "parent_event.owner": { equals: user.id } },
        ] as const,
      };
    },
  },
  hooks: {
    beforeDelete: [preventEventDeletion],
    beforeChange: [
      validateEvent,
      ({
        data,
        originalDoc,
        req,
      }: Parameters<CollectionBeforeChangeHook<Event>>[0]) => {
        const fields = [
          "reflection_form",
          "reflection_release_at",
          "reflection_deadline",
          "reflection_released_early_at",
          "reflection_released_early_by",
        ] as const;
        const changesAssignment = fields.some(
          field =>
            Object.prototype.hasOwnProperty.call(data, field) &&
            data[field] !== originalDoc?.[field],
        );
        if (changesAssignment && req.user && !canAssignForms(req.user)) {
          throw new Error(
            "Only VP, President, or superadmin can change reflection assignment settings.",
          );
        }
        return data;
      },
    ],
    afterChange: [
      async ({ doc, req }: Parameters<CollectionAfterChangeHook<Event>>[0]) => {
        if (idOf(doc.reflection_form) && doc.reflection_deadline) {
          await reconcileEventReflection(
            req.payload,
            doc,
            req.user?.id,
            (req.context?.assignmentSource as
              AssignmentSource.EARLY_RELEASE | undefined) ||
              AssignmentSource.MANUAL_RECONCILE,
            req,
          );
        }
      },
    ],
  },
  fields: [
    {
      type: "tabs",
      tabs: [
        // ── Tab 1: Basic Info ────────────────────────────────
        {
          label: "Basic Info",
          fields: [
            {
              name: "event_structure",
              type: "select",
              required: true,
              defaultValue: "standalone",
              options: ["standalone", "multi_day", "day"],
            },
            {
              name: "parent_event",
              type: "relationship",
              relationTo: "events",
              index: true,
              filterOptions: { event_structure: { equals: "multi_day" } },
              admin: { condition: data => data.event_structure === "day" },
            },
            { name: "name", type: "text", required: true },
            {
              name: "event_type",
              type: "relationship",
              relationTo: "tags",
              label: "Event Type",
              filterOptions: () => tagsOfKind("event_type"),
              // Hidden drafts may omit the type; it is required once the event is visible.
              validate: (
                value: unknown,
                { data }: { data: Partial<{ is_visible: boolean }> },
              ) =>
                value || !data?.is_visible
                  ? true
                  : "Event Type is required before publishing.",
              admin: {
                description:
                  "Managed under Utilities → Tags. Adding a type is a row, not a deploy.",
              },
            },
            {
              name: "department",
              type: "relationship",
              relationTo: "tags",
              label: "Organizing Department",
              filterOptions: () => tagsOfKind("department"),
            },
            {
              type: "row",
              fields: [
                {
                  name: "date_begin",
                  type: "date",
                  required: true,
                  admin: {
                    date: { pickerAppearance: "dayAndTime", timeIntervals: 10 },
                  },
                },
                {
                  name: "date_end",
                  type: "date",
                  admin: {
                    date: { pickerAppearance: "dayAndTime", timeIntervals: 10 },
                  },
                },
              ],
            },
            {
              name: "location",
              type: "relationship",
              relationTo: "tags",
              label: "Location",
              filterOptions: () => tagsOfKind("location"),
              admin: {
                description:
                  "Managed under Utilities → Tags. Nest a venue under its campus with the Parent field.",
              },
            },
            { name: "image_url", type: "text", label: "Poster Image URL" },
            { name: "description", type: "textarea" },
            { name: "is_visible", type: "checkbox", defaultValue: true },
            // Legacy JSON field, keeping for backward compatibility if needed, or migration
            {
              name: "info",
              type: "json",
              admin: {
                readOnly: true,
                description: "Legacy info field (read-only)",
                condition: data => !!data.info,
                components: { Field: "@/components/payload/JsonView#JsonView" },
              },
            },
          ],
        },

        // ── Tab 2: Application (Form & Config) ───────────────
        {
          label: "Application",
          fields: [
            {
              name: "subscription_form",
              type: "relationship",
              relationTo: "forms",
              required: false,
            },
            {
              name: "applicationPreview",
              type: "ui",
              admin: {
                components: {
                  Field:
                    "@/components/payload/EventFormPreview#EventFormPreview",
                },
              },
            },
            {
              type: "row",
              fields: [
                {
                  name: "registration_opens_at",
                  type: "date",
                  admin: {
                    date: { pickerAppearance: "dayAndTime", timeIntervals: 10 },
                  },
                },
                {
                  name: "registration_closes_at",
                  type: "date",
                  admin: {
                    date: { pickerAppearance: "dayAndTime", timeIntervals: 10 },
                  },
                },
              ],
            },
            {
              type: "row",
              fields: [
                {
                  name: "participant_limit",
                  type: "number",
                  label: "Participant Limit",
                  admin: {
                    description:
                      "Maximum number of participants (0 = unlimited)",
                  },
                  defaultValue: 0,
                },
                {
                  name: "is_registration_closed",
                  type: "checkbox",
                  label: "Force Close Registration",
                },
              ],
            },
            {
              name: "status_override",
              type: "radio",
              options: [
                { label: "Auto (Time-based)", value: "auto" },
                { label: "Force Open", value: "open" },
                { label: "Force Closed", value: "closed" },
              ],
              defaultValue: "auto",
              admin: {
                description: "Override automatic opening/closing times",
                layout: "horizontal",
              },
            },
          ],
        },

        // ── Tab 3: Participants (Selection & Details) ───────
        {
          label: "Participants",
          fields: [
            {
              name: "registration_selection_mode",
              type: "select",
              label: "Registration Selection",
              options: [
                { label: "Manual review", value: "manual" },
                {
                  label: "Automatically accept (attendee confirms)",
                  value: "accepted",
                },
                { label: "Automatically confirm", value: "confirmed" },
              ],
              defaultValue: "manual",
              required: true,
            },
            {
              name: "registrationFlowDiagram", // Visual Aid
              type: "ui",
              admin: {
                components: {
                  Field: "@/components/payload/RegistrationFlowDiagram#default",
                },
              },
            },
            {
              type: "row",
              fields: [
                {
                  name: "max_waiting_list",
                  type: "number",
                  // False positive: the deprecation is for `min` on relationship fields.
                  // eslint-disable-next-line @typescript-eslint/no-deprecated
                  min: 0,
                  admin: {
                    description: "Limit size of waiting list (0 = unlimited)",
                  },
                },
              ],
            },
            {
              name: "custom_acceptance_email",
              type: "textarea",
              label: "Custom Acceptance Email Message",
              admin: {
                description:
                  "Optional message included in the acceptance email",
              },
            },
            {
              name: "participant_detail",
              type: "richText",
              label: "Hidden Details (Revealed to Confirmed Participants)",
              admin: {
                description:
                  'Add LINE group link, meeting location, instructions here. Only visible to users with "confirmed" status.',
              },
              access: {
                // REST API: only staff with manage_events see this field.
                // Server-rendered pages that need to show it to confirmed participants
                // must call payload with `overrideAccess: true` AFTER verifying the
                // user's registration status. This keeps the raw /api/events/:id
                // endpoint from leaking hidden details to unauthenticated clients.
                read: ({ req: { user } }) => {
                  if (!user) return false;
                  return hasPermission(user, "manage_events");
                },
              },
            },
            {
              name: "loa_form",
              type: "relationship",
              relationTo: "forms",
              label: "Leave of Absence Form",
              admin: {
                description:
                  'Form users submit to request leave. Linked from the "Decline" button.',
              },
            },
          ],
        },

        // ── Tab 4: Feedback ──────────────────────────────────
        {
          label: "Feedback",
          fields: [
            {
              name: "reflection_form",
              type: "relationship",
              relationTo: "forms",
            },
            {
              name: "reflection_release_at",
              type: "date",
              admin: {
                date: { pickerAppearance: "dayAndTime", timeIntervals: 10 },
                description:
                  "Defaults to event end when left blank. Set to now to release early.",
              },
            },
            {
              name: "reflection_deadline",
              type: "date",
              admin: {
                date: { pickerAppearance: "dayAndTime", timeIntervals: 10 },
              },
            },
            {
              name: "gallery_links",
              type: "array",
              labels: { singular: "Photo link", plural: "Photo links" },
              admin: {
                description:
                  "Links to photo albums from the event. Shown on the event page after it ends.",
              },
              fields: [
                { name: "title", type: "text", required: true },
                { name: "url", type: "text", required: true },
              ],
            },
            {
              name: "reflection_released_early_at",
              type: "date",
              admin: { readOnly: true },
            },
            {
              name: "reflection_released_early_by",
              type: "relationship",
              relationTo: "users",
              admin: { readOnly: true },
            },
            {
              name: "release_reflection_now",
              type: "ui",
              admin: {
                components: {
                  Field:
                    "@/components/payload/ReleaseReflectionButton#ReleaseReflectionButton",
                },
              },
            },
            {
              name: "is_reflection_open",
              type: "checkbox",
              label: "Open Reflection Form",
            },
          ],
        },
      ],
    },

    // Sidebar items
    {
      name: "owner",
      type: "relationship",
      relationTo: "users",
      admin: { position: "sidebar" },
    },
    {
      name: "coordinator",
      type: "relationship",
      relationTo: "users",
      label: "Event Coordinator",
      admin: { position: "sidebar" },
    },
    {
      name: "groups",
      type: "relationship",
      relationTo: "groups",
      hasMany: true,
      admin: { position: "sidebar" },
    },
    isSampleField,
  ],
};
