import { ZodError } from "zod";

const OUTDATED_FORM_MESSAGE =
  "This form contains outdated data. Refresh the page and try again.";

export function isInfrastructureError(error: unknown) {
  if (!(error instanceof Error)) return false;
  return /^Mongo|^BSON/.test(error.name) ||
    /mongodb(?:\+srv)?:\/\/|server selection|querySrv|ECONNREFUSED|ETIMEDOUT|ENOTFOUND|SSL routines|TLS handshake/i.test(error.message);
}

export function publicErrorMessage(error: unknown) {
  if (error instanceof ZodError) {
    const messages = error.issues.map((issue) =>
      issue.code === "unrecognized_keys" ? OUTDATED_FORM_MESSAGE : issue.message,
    );
    return [...new Set(messages)].join(" ") || "Check the form fields and try again.";
  }
  if (error instanceof Error && (("code" in error && error.code === 11000) || error.message.includes("E11000")))
    return "409: This record already exists. Refresh and review existing data.";
  if (isInfrastructureError(error)) return "503: The service is temporarily unavailable. Please try again shortly.";
  return error instanceof Error ? error.message : "Request failed";
}
