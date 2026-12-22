"use client";

import { useState } from "react";
import { leadInputSchema, SERVICE_OPTIONS } from "@/lib/validation";

const INITIAL_FORM = {
  customerName: "",
  mobile: "",
  city: "",
  serviceCode: "",
  description: "",
};

export default function RequestServiceForm() {
  const [form, setForm] = useState(INITIAL_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState("");
  const [result, setResult] = useState(null);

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
        setServerError(data.error || "Failed to submit enquiry.");
        return;
      }

      setResult(data);
      setForm(INITIAL_FORM);
    } catch {
      setServerError("Network error while submitting enquiry. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSubmit}
        noValidate
        className="rounded-xl border border-zinc-200 bg-white p-6 shadow-sm space-y-5"
      >
        <div>
          <label
            htmlFor="customerName"
            className="block text-sm font-medium text-zinc-800"
          >
            Customer Name
          </label>
          <input
            id="customerName"
            name="customerName"
            type="text"
            value={form.customerName}
            onChange={handleChange}
            placeholder="e.g., Aarav Sharma"
            className="mt-1.5 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-zinc-900 focus:outline-none"
          />
          {fieldErrors.customerName && (
            <p className="mt-1 text-xs text-red-600">
              {fieldErrors.customerName}
            </p>
          )}
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label
              htmlFor="mobile"
              className="block text-sm font-medium text-zinc-800"
            >
              Mobile Number
            </label>
            <input
              id="mobile"
              name="mobile"
              type="tel"
              value={form.mobile}
              onChange={handleChange}
              placeholder="10-digit mobile (e.g., 9876543210)"
              className="mt-1.5 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-zinc-900 focus:outline-none"
            />
            {fieldErrors.mobile && (
              <p className="mt-1 text-xs text-red-600">{fieldErrors.mobile}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="city"
              className="block text-sm font-medium text-zinc-800"
            >
              City
            </label>
            <input
              id="city"
              name="city"
              type="text"
              value={form.city}
              onChange={handleChange}
              placeholder="e.g., Bengaluru"
              className="mt-1.5 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-zinc-900 focus:outline-none"
            />
            {fieldErrors.city && (
              <p className="mt-1 text-xs text-red-600">{fieldErrors.city}</p>
            )}
          </div>
        </div>

        <div>
          <label
            htmlFor="serviceCode"
            className="block text-sm font-medium text-zinc-800"
          >
            Service Type
          </label>
          <select
            id="serviceCode"
            name="serviceCode"
            value={form.serviceCode}
            onChange={handleChange}
            className="mt-1.5 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm focus:border-zinc-900 focus:outline-none"
          >
            <option value="">Select a service...</option>
            {SERVICE_OPTIONS.map((opt) => (
              <option key={opt.code} value={opt.code}>
                {opt.label}
              </option>
            ))}
          </select>
          {fieldErrors.serviceCode && (
            <p className="mt-1 text-xs text-red-600">
              {fieldErrors.serviceCode}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="description"
            className="block text-sm font-medium text-zinc-800"
          >
            Description of the Requirement
          </label>
          <textarea
            id="description"
            name="description"
            rows={4}
            value={form.description}
            onChange={handleChange}
            placeholder="Describe what you need help with..."
            className="mt-1.5 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-zinc-900 focus:outline-none"
          />
          {fieldErrors.description && (
            <p className="mt-1 text-xs text-red-600">
              {fieldErrors.description}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-lg bg-zinc-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? "Submitting & Allocating..." : "Submit Enquiry"}
        </button>
      </form>

      {serverError && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
        >
          <p className="font-semibold">Enquiry Rejected</p>
          <p className="mt-1">{serverError}</p>
        </div>
      )}

      {result && result.lead && (
        <div
          className={`rounded-xl border p-5 text-sm ${
            result.lead.status === "ALLOCATED"
              ? "border-emerald-200 bg-emerald-50 text-emerald-950"
              : "border-amber-200 bg-amber-50 text-amber-950"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold">
              {result.lead.status === "ALLOCATED"
                ? "Enquiry Saved & Allocated to 3 Providers"
                : "Enquiry Saved — Pending Allocation"}
            </h2>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                result.lead.status === "ALLOCATED"
                  ? "bg-emerald-200 text-emerald-900"
                  : "bg-amber-200 text-amber-900"
              }`}
            >
              {result.lead.status}
            </span>
          </div>

          <p className="mt-2 text-xs opacity-80">
            Lead ID: <span className="font-mono">{result.lead.id}</span> ·
            Mobile: <span className="font-mono">{result.lead.mobile}</span> ·
            Service: {result.lead.serviceName}
          </p>

          {result.lead.status === "PENDING" && result.lead.pendingReason && (
            <p className="mt-3 rounded-lg bg-white/70 p-3 text-xs font-medium text-amber-900">
              Pending reason: {result.lead.pendingReason}
            </p>
          )}

          {result.assignedProviders && result.assignedProviders.length > 0 && (
            <div className="mt-4 space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider opacity-75">
                Assigned Providers ({result.assignedProviders.length})
              </p>
              <div className="grid gap-2 sm:grid-cols-3">
                {result.assignedProviders.map((prov) => {
                  const notif = result.notifications?.find(
                    (n) => n.providerId === prov.id
                  );
                  return (
                    <div
                      key={prov.id}
                      className="rounded-lg border border-emerald-200 bg-white p-3 text-xs"
                    >
                      <p className="font-semibold text-zinc-900">
                        {prov.name} ({prov.code})
                      </p>
                      <p className="mt-0.5 text-zinc-600">
                        Quota: {prov.usedQuota}/{prov.monthlyQuota}
                      </p>
                      {notif && (
                        <p className="mt-1">
                          Email:{" "}
                          <span
                            className={`font-semibold ${
                              notif.status === "SENT"
                                ? "text-emerald-700"
                                : "text-red-600"
                            }`}
                          >
                            {notif.status}
                          </span>
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
