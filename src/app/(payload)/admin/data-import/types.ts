// Kept out of actions.ts: a "use server" file may only export async functions.
export enum ImportEntity {
  Users = "users",
  Events = "events",
  Forms = "forms",
  FormSubmissions = "form-submissions",
  Registrations = "registrations",
}

export enum InputFormat {
  JSON = "json",
  CSV = "csv",
}
