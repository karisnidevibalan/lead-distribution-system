"use client";

import { useRef, useState } from "react";
import { leadInputSchema, SERVICE_OPTIONS } from "@/lib/validation";
import Button from "@/components/ui/Button";
import Field, { getControlClassName } from "@/components/ui/Field";
import Notice from "@/components/ui/Notice";
import StatusLabel from "@/components/ui/StatusLabel";

const INITIAL_FORM = {
  customerName: "",
  mobile: "",
  city: "",
  serviceCode: "",
  description: "",
};

const SERVICE_DESCRIPTIONS = {
  S1: "Standard service tier 1",
  S2: "Standard service tier 2",
  S3: "Cross-provider priority tier 3",
};

export default function RequestServiceForm() {
  const [form, setForm] = useState(INITIAL_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState("");
  const [result, setResult] = useState(null);

  // Synchronous lock prevents accidental double-submission before React re-renders.
  const submitLockRef = useRef(false);

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (submitLockRef.current) return;

    setServerError("");
    setResult(null);

    const parsed = leadInputSchema.safeParse(form);
    if (!parsed.success) {
      const nextErrors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] || "form";
        if (!nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      setFieldErrors(nextErrors);
      return;
    }

    submitLockRef.current = true;
    setFieldErrors({});
    setSubmitting(true);

    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });

      const data = await res.json();

      if (!res.ok) {
        if (data.fieldErrors) {
          setFieldErrors(data.fieldErrors);
        }
        setServerError(data.error || "Could not submit your request.");
        return;
      }

      setResult(data);
      setForm(INITIAL_FORM);
    } catch {
      setServerError("Network error while submitting request. Please try again.");
    } finally {
      submitLockRef.current = false;
      setSubmitting(false);
    }
  }

  const isAllocated = result?.lead?.status === "ALLOCATED";

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSubmit}
        noValidate
        className="space-y-5 rounded-xl border border-[#1E293B] bg-[#0F172A] p-5 shadow-[0_12px_30px_rgba(2,6,23,0.45)] sm:p-6"
      >
        <Field
          id="customerName"
          label="Customer name"
          required
          error={fieldErrors.customerName}
        >
          <input
            id="customerName"
            name="customerName"
            type="text"
            autoComplete="name"
            value={form.customerName}
            onChange={handleChange}
            aria-invalid={Boolean(fieldErrors.customerName)}
            aria-describedby={
              fieldErrors.customerName ? "customerName-error" : undefined
            }
            placeholder="Aarav Sharma"
            className={getControlClassName(Boolean(fieldErrors.customerName))}
          />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            id="mobile"
            label="Mobile number"
            required
            hint="10 digits; +91 or leading 0 accepted"
            error={fieldErrors.mobile}
          >
            <input
              id="mobile"
              name="mobile"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              value={form.mobile}
              onChange={handleChange}
              aria-invalid={Boolean(fieldErrors.mobile)}
              aria-describedby={fieldErrors.mobile ? "mobile-error" : undefined}
              placeholder="9876543210"
              className={getControlClassName(Boolean(fieldErrors.mobile))}
            />
          </Field>

          <Field
            id="city"
            label="City"
            required
            error={fieldErrors.city}
          >
            <input
              id="city"
              name="city"
              type="text"
              autoComplete="address-level2"
              value={form.city}
              onChange={handleChange}
              aria-invalid={Boolean(fieldErrors.city)}
              aria-describedby={fieldErrors.city ? "city-error" : undefined}
              placeholder="Bengaluru"
              className={getControlClassName(Boolean(fieldErrors.city))}
            />
          </Field>
        </div>

        <fieldset
          aria-invalid={Boolean(fieldErrors.serviceCode)}
          aria-describedby={
            fieldErrors.serviceCode ? "serviceCode-error" : undefined
          }
          className="space-y-2"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <legend className="text-sm font-medium text-[#F8FAFC]">
              Service type
              <span className="ml-1 text-[#F87171]" aria-hidden="true">
                *
              </span>
            </legend>
            {fieldErrors.serviceCode && (
              <p
                id="serviceCode-error"
                role="alert"
                className="text-xs font-medium text-[#FCA5A5]"
              >
                {fieldErrors.serviceCode}
              </p>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            {SERVICE_OPTIONS.map((opt) => {
              const selected = form.serviceCode === opt.code;
              return (
                <label
                  key={opt.code}
                  htmlFor={`service-${opt.code}`}
                  className={`flex cursor-pointer items-start gap-3 rounded-lg p-3.5 transition-colors focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[#14B8A6] ${
                    selected
                      ? "border-2 border-[#14B8A6] bg-[#134E4A]"
                      : fieldErrors.serviceCode
                        ? "border border-[#F87171] bg-[#1E293B] hover:bg-[#334155]/70"
                        : "border border-[#475569] bg-[#1E293B] hover:border-[#64748B] hover:bg-[#334155]/70"
                  }`}
                >
                  <input
                    id={`service-${opt.code}`}
                    type="radio"
                    name="serviceCode"
                    value={opt.code}
                    checked={selected}
                    onChange={handleChange}
                    className="mt-0.5 h-4 w-4 accent-[#14B8A6]"
                  />
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-[#F8FAFC]">
                      {opt.label}
                    </span>
                    <span className="mt-0.5 block text-xs text-[#CBD5E1]">
                      {SERVICE_DESCRIPTIONS[opt.code]}
                    </span>
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <Field
          id="description"
          label="Requirement description"
          required
          error={fieldErrors.description}
        >
          <textarea
            id="description"
            name="description"
            rows={4}
            value={form.description}
            onChange={handleChange}
            aria-invalid={Boolean(fieldErrors.description)}
            aria-describedby={
              fieldErrors.description ? "description-error" : undefined
            }
            placeholder="Describe the work, timeline, or location details..."
            className={getControlClassName(Boolean(fieldErrors.description))}
          />
        </Field>

        <Button
          type="submit"
          size="lg"
          loading={submitting}
          className="w-full"
        >
          {submitting ? "Submitting request..." : "Submit request"}
        </Button>
      </form>

      {serverError && (
        <Notice tone="error" title="Request could not be submitted">
          <p>{serverError}</p>
        </Notice>
      )}

      {result?.lead && (
        <Notice
          tone={isAllocated ? "success" : "warning"}
          title={
            isAllocated
              ? "Request sent to three providers"
              : "Request saved and waiting for assignment"
          }
        >
          <div className="mt-1 space-y-2">
            <StatusLabel
              tone={isAllocated ? "success" : "warning"}
              label={isAllocated ? "Sent to 3 providers" : "Waiting"}
            />
            <p>
              {isAllocated
                ? "Your enquiry has been matched and delivered to three eligible service providers."
                : "Your enquiry has been saved in our queue and will be assigned as soon as provider capacity becomes available."}
            </p>
            <p className="tabular font-mono text-[11px] text-[#4A5568]">
              Reference: {result.lead.id} · Mobile: {result.lead.mobile} ·{" "}
              {result.lead.serviceName}
            </p>
          </div>
        </Notice>
      )}
    </div>
  );
}
