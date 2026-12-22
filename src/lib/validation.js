import { z } from "zod";

/**
 * Normalizes a mobile number string to 10 digits.
 * Strips spaces/punctuation and removes a leading "0" (11 digits) or "91" (12 digits).
 */
export function normalizeMobile(raw) {
  const digits = String(raw || "").replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith("0")) {
    return digits.slice(1);
  }
  return digits;
}

export const SERVICE_OPTIONS = [
  { code: "S1", label: "Service 1" },
  { code: "S2", label: "Service 2" },
  { code: "S3", label: "Service 3" },
];

export const leadInputSchema = z.object({
  customerName: z
    .string()
    .trim()
    .min(2, "Customer name must be at least 2 characters")
    .max(100, "Customer name is too long"),
  mobile: z
    .string()
    .trim()
    .transform(normalizeMobile)
    .refine((val) => /^\d{10}$/.test(val), {
      message: "Enter a valid 10-digit mobile number",
    }),
  city: z
    .string()
    .trim()
    .min(2, "City must be at least 2 characters")
    .max(80, "City name is too long"),
  serviceCode: z.enum(["S1", "S2", "S3"], {
    message: "Select Service 1, Service 2, or Service 3",
  }),
  description: z
    .string()
    .trim()
    .min(5, "Description must be at least 5 characters")
    .max(1000, "Description must be 1000 characters or fewer"),
});
