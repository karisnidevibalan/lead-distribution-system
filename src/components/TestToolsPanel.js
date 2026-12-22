"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Button from "@/components/ui/Button";
import DataTable from "@/components/ui/DataTable";
import Field, { getControlClassName } from "@/components/ui/Field";
import Notice from "@/components/ui/Notice";
import QuotaSlots from "@/components/ui/QuotaSlots";
import StatusLabel from "@/components/ui/StatusLabel";

function formatTime(iso) {
  if (!iso) return "-";
  return new Intl.DateTimeFormat("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    timeZone: "Asia/Kolkata",
  }).format(new Date(iso));
}

function generateUniqueMobile(seedOffset) {
  // Produces a deterministic-length 10-digit Indian-style mobile starting with 9.
  const tail = String((Date.now() % 10000000) * 100 + (seedOffset % 100))
    .slice(-9)
    .padStart(9, "0");
  return `9${tail}`;
}

export default function TestToolsPanel({ initialAuthenticated }) {
  const [authenticated, setAuthenticated] = useState(initialAuthenticated);
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  const [state, setState] = useState(null);
  const [stateLoading, setStateLoading] = useState(false);
  const [stateError, setStateError] = useState("");

  const [busyKey, setBusyKey] = useState("");
  const [leadServiceMode, setLeadServiceMode] = useState("MIX");
  const [selectedProviderCode, setSelectedProviderCode] = useState("P1");
  const [selectedPaymentId, setSelectedPaymentId] = useState("");
  const [lastWebhookEvent, setLastWebhookEvent] = useState(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [actionLog, setActionLog] = useState([]);

  const mobileCounterRef = useRef(1);

  const appendLog = useCallback((group, action, tone, outcomeLabel, details) => {
    setActionLog((prev) => [
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        time: new Date().toISOString(),
        group,
        action,
        tone,
        outcomeLabel,
        details,
      },
      ...prev.slice(0, 29),
    ]);
  }, []);

  const refreshState = useCallback(async ({ silent = false } = {}) => {
    if (!silent) {
      setStateLoading(true);
    }
    try {
      const res = await fetch("/api/test-tools/state", { cache: "no-store" });
      if (res.status === 401) {
        setAuthenticated(false);
        setState(null);
        return;
      }
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to load state.");
      }
      setState(json);
      setStateError("");
      setSelectedPaymentId((prev) => {
        if (prev && json.recentPayments?.some((p) => p.id === prev)) {
          return prev;
        }
        return json.recentPayments?.[0]?.id || "";
      });
    } catch (err) {
      setStateError(err.message || "Could not fetch test-tools state.");
    } finally {
      if (!silent) {
        setStateLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    if (!authenticated) return;
    let cancelled = false;
    async function loadInitial() {
      if (!cancelled) {
        await refreshState({ silent: true });
      }
    }
    loadInitial();
    return () => {
      cancelled = true;
    };
  }, [authenticated, refreshState]);

  async function handleLogin(e) {
    e.preventDefault();
    setAuthError("");
    setAuthLoading(true);
    try {
      const res = await fetch("/api/admin/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const json = await res.json();
      if (!res.ok) {
        setAuthError(json.error || "Authentication failed.");
        return;
      }
      setPassword("");
      setAuthenticated(true);
      appendLog("Auth", "Admin sign in", "success", "Unlocked", "Session cookie set.");
    } catch {
      setAuthError("Network error while signing in.");
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleLogout() {
    setBusyKey("logout");
    try {
      await fetch("/api/admin/session", { method: "DELETE" });
      setAuthenticated(false);
      setState(null);
      setConfirmReset(false);
    } finally {
      setBusyKey("");
    }
  }

  async function runParallelLeads(count) {
    const key = `leads-${count}`;
    setBusyKey(key);
    const servicesCycle = ["S1", "S2", "S3"];
    const baseOffset = mobileCounterRef.current;
    mobileCounterRef.current += count + 5;

    const payloads = Array.from({ length: count }, (_, idx) => {
      const seq = baseOffset + idx;
      const serviceCode =
        leadServiceMode === "MIX"
          ? servicesCycle[idx % 3]
          : leadServiceMode;
      return {
        customerName: `Test Lead ${seq}`,
        mobile: generateUniqueMobile(seq),
        city: ["Bengaluru", "Pune", "Hyderabad", "Chennai"][idx % 4],
        serviceCode,
        description: `Automated ${count}-request test #${idx + 1} (${serviceCode})`,
      };
    });

    const t0 = Date.now();
    try {
      const responses = await Promise.all(
        payloads.map(async (payload) => {
          const res = await fetch("/api/leads", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          });
          const data = await res.json().catch(() => ({}));
          return { status: res.status, data };
        })
      );
      const elapsed = Date.now() - t0;

      const allocated = responses.filter(
        (r) => r.status === 201 && r.data?.lead?.status === "ALLOCATED"
      ).length;
      const pending = responses.filter(
        (r) => r.status === 201 && r.data?.lead?.status === "PENDING"
      ).length;
      const rejected = responses.filter((r) => r.status >= 400).length;

      const tone =
        rejected > 0 ? "error" : pending > 0 ? "warning" : "success";
      appendLog(
        "Leads",
        count === 1
          ? "Generate 1 test lead"
          : `Generate ${count} leads in parallel`,
        tone,
        `${allocated} allocated, ${pending} pending`,
        `Completed in ${elapsed}ms · ${rejected} rejected · Mode: ${leadServiceMode}`
      );
      await refreshState();
    } catch (err) {
      appendLog("Leads", `Generate ${count} leads`, "error", "Failed", err.message);
    } finally {
      setBusyKey("");
    }
  }

  async function handleCreatePayment() {
    setBusyKey("subscribe");
    try {
      const res = await fetch("/api/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ providerCode: selectedProviderCode, amount: 999 }),
      });
      const json = await res.json();
      if (!res.ok) {
        appendLog(
          "Payments",
          "Create pending payment",
          "error",
          `HTTP ${res.status}`,
          json.error || "Failed"
        );
        return;
      }
      setSelectedPaymentId(json.payment.id);
      appendLog(
        "Payments",
        `Create pending payment (${selectedProviderCode})`,
        "info",
        "Pending",
        `Payment ${json.payment.id} created; quota remains unchanged until webhook succeeds.`
      );
      await refreshState();
    } catch (err) {
      appendLog("Payments", "Create pending payment", "error", "Failed", err.message);
    } finally {
      setBusyKey("");
    }
  }

  async function handleWebhookDispatch(mode) {
    const selectedPay = recentPayments.find((p) => p.id === selectedPaymentId);
    const duplicateTarget =
      selectedPay && selectedPay.status !== "PENDING" && selectedPay.eventId
        ? {
            eventId: selectedPay.eventId,
            paymentId: selectedPay.id,
            eventType: selectedPay.eventType || "payment.succeeded",
          }
        : lastWebhookEvent;

    if (mode === "duplicate" && !duplicateTarget) {
      appendLog(
        "Webhooks",
        "Trigger duplicate webhook",
        "warning",
        "No prior event",
        "Select a processed payment or run a webhook first so we have an eventId to replay."
      );
      return;
    }

    const targetPaymentId =
      mode === "duplicate"
        ? duplicateTarget.paymentId
        : selectedPaymentId ||
          (mode === "invalid_signature" ? "000000000000000000000000" : "");
    if (!targetPaymentId) {
      appendLog(
        "Webhooks",
        `Webhook (${mode})`,
        "warning",
        "Select payment",
        "Create a pending payment first."
      );
      return;
    }

    setBusyKey(`wh-${mode}`);
    try {
      const payload = {
        mode,
        paymentId: targetPaymentId,
        ...(mode === "duplicate"
          ? {
              eventId: duplicateTarget.eventId,
              eventType: duplicateTarget.eventType,
            }
          : {}),
      };

      const res = await fetch("/api/test-tools/webhook-dispatch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      const wh = json.webhookResponse || {};
      const status = json.httpStatus || res.status;

      if (mode === "succeed" || mode === "fail") {
        setLastWebhookEvent({
          eventId: json.dispatched.eventId,
          paymentId: json.dispatched.paymentId,
          eventType: json.dispatched.eventType,
        });
      }

      const tone =
        status === 200
          ? "success"
          : status === 409
            ? "warning"
            : "error";
      const label =
        wh.outcome || (status === 200 ? "Accepted" : `HTTP ${status}`);

      appendLog(
        "Webhooks",
        `Dispatch ${mode.replace("_", " ")}`,
        tone,
        `${label} (${status})`,
        wh.error ||
          (wh.quotaReset
            ? `Provider ${wh.providerCode} quota reset to 0 (event ${json.dispatched?.eventId})`
            : `Payment ${wh.paymentStatus || ""} processed (event ${json.dispatched?.eventId})`)
      );
      await refreshState();
    } catch (err) {
      appendLog("Webhooks", `Dispatch ${mode}`, "error", "Failed", err.message);
    } finally {
      setBusyKey("");
    }
  }

  async function handleAdminAction(actionPayload, logGroup, logTitle) {
    const key = `${actionPayload.action}-${actionPayload.providerCode || actionPayload.leadId || "all"}`;
    setBusyKey(key);
    try {
      const res = await fetch("/api/test-tools/actions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(actionPayload),
      });
      const json = await res.json();
      if (!res.ok) {
        appendLog(logGroup, logTitle, "error", `HTTP ${res.status}`, json.error || "Failed");
        return;
      }

      let details = "Completed.";
      let outcome = "Success";
      let tone = "success";

      if (actionPayload.action === "toggleNotificationFailure") {
        outcome = json.forceNotificationFailure ? "Failures ON" : "Failures OFF";
        tone = json.forceNotificationFailure ? "warning" : "success";
        details = `Simulated email failures ${json.forceNotificationFailure ? "enabled" : "disabled"} in database.`;
      } else if (actionPayload.action === "toggleProviderActive") {
        outcome = json.isActive ? "Active" : "Inactive";
        tone = json.isActive ? "success" : "warning";
        details = `Provider ${json.providerCode} marked ${outcome.toLowerCase()}.`;
      } else if (actionPayload.action === "retryLead") {
        outcome = json.status;
        tone = json.status === "ALLOCATED" ? "success" : "warning";
        details =
          json.status === "ALLOCATED"
            ? `Lead allocated to ${json.assignedCount} providers.`
            : json.pendingReason || "Still pending.";
      } else if (actionPayload.action === "retryNotifications") {
        outcome = `${json.sent} sent, ${json.failed} failed`;
        tone = json.failed > 0 ? "warning" : "success";
        details = `Retried ${json.retried} notification records without creating new assignments.`;
      } else if (actionPayload.action === "retryAll") {
        outcome = `${json.leadsAllocated} allocated · ${json.notificationsSent} sent`;
        tone =
          json.leadsStillPending > 0 || json.notificationsFailed > 0
            ? "warning"
            : "success";
        details = `Leads retried: ${json.leadsRetried} (${json.leadsStillPending} still pending). Notifications retried: ${json.notificationsRetried} (${json.notificationsFailed} failed).`;
      } else if (actionPayload.action === "resetDemoData") {
        setConfirmReset(false);
        setLastWebhookEvent(null);
        setSelectedPaymentId("");
        outcome = "Reset complete";
        details = `Cleared leads, assignments, notifications, payments, and webhook history (period ${json.period}).`;
      }

      appendLog(logGroup, logTitle, tone, outcome, details);
      await refreshState();
    } catch (err) {
      appendLog(logGroup, logTitle, "error", "Failed", err.message);
    } finally {
      setBusyKey("");
    }
  }

  if (!authenticated) {
    return (
      <div className="mx-auto max-w-md rounded-xl border border-[#D1D5DB] bg-white p-6 shadow-[0_12px_30px_rgba(17,24,39,0.06)]">
        <h2 className="text-lg font-bold text-[#111827]">
          Admin sign in required
        </h2>
        <p className="mt-1 text-xs leading-5 text-[#4B5563]">
          Enter the admin password configured in your server environment to
          unlock testing tools and subscription endpoints.
        </p>

        <form onSubmit={handleLogin} className="mt-5 space-y-4">
          <Field
            id="admin-password"
            label="Admin password"
            required
            hint="Password: admin@123"
            error={authError}
          >
            <input
              id="admin-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              placeholder="Enter ADMIN_PASSWORD"
              className={getControlClassName(Boolean(authError))}
            />
          </Field>

          <Button type="submit" loading={authLoading} className="w-full">
            Unlock test tools
          </Button>
        </form>
      </div>
    );
  }

  const providers = state?.providers || [];
  const pendingLeads = state?.pendingLeads || [];
  const failedNotifications = state?.failedNotifications || [];
  const recentPayments = state?.recentPayments || [];
  const recentWebhookLogs = state?.recentWebhookLogs || [];
  const selectedPayment = recentPayments.find((p) => p.id === selectedPaymentId);
  const duplicateTarget =
    selectedPayment &&
    selectedPayment.status !== "PENDING" &&
    selectedPayment.eventId
      ? {
          eventId: selectedPayment.eventId,
          paymentId: selectedPayment.id,
          eventType: selectedPayment.eventType || "payment.succeeded",
        }
      : lastWebhookEvent;

  const logColumns = [
    {
      key: "time",
      label: "Time",
      cellClassName: "tabular font-mono whitespace-nowrap text-[#4B5563]",
      render: (row) => formatTime(row.time),
    },
    {
      key: "group",
      label: "Group",
      cellClassName: "font-semibold whitespace-nowrap",
    },
    {
      key: "action",
      label: "Action",
    },
    {
      key: "outcomeLabel",
      label: "Outcome",
      render: (row) => <StatusLabel tone={row.tone} label={row.outcomeLabel} />,
    },
    {
      key: "details",
      label: "Details",
      cellClassName: "text-[#4B5563]",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Top status bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#D1D5DB] bg-white p-4 shadow-[0_12px_30px_rgba(17,24,39,0.06)]">
        <div className="flex flex-wrap items-center gap-3">
          <StatusLabel tone="success" label="Admin session active" />
          {state?.fetchedAt && (
            <span className="tabular text-xs text-[#4B5563]">
              State synced: {formatTime(state.fetchedAt)}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            loading={stateLoading}
            onClick={refreshState}
          >
            Refresh state
          </Button>
          <Button
            variant="secondary"
            size="sm"
            loading={busyKey === "logout"}
            onClick={handleLogout}
          >
            Sign out
          </Button>
        </div>
      </div>

      {stateError && (
        <Notice tone="error" title="Could not load admin state">
          <p>{stateError}</p>
        </Notice>
      )}

      {/* 4 Grouped Action Sections */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* 1. Leads */}
        <section className="space-y-4 rounded-xl border border-[#D1D5DB] bg-white p-5 shadow-[0_12px_30px_rgba(17,24,39,0.06)]">
          <div className="border-b border-[#E5E7EB] pb-3">
            <h2 className="text-base font-bold text-[#111827]">1. Leads</h2>
            <p className="mt-0.5 text-xs text-[#4B5563]">
              Send single or real parallel HTTP bursts with unique 10-digit
              mobiles.
            </p>
          </div>

          <Field id="lead-service-mode" label="Target service">
            <select
              id="lead-service-mode"
              value={leadServiceMode}
              onChange={(e) => setLeadServiceMode(e.target.value)}
              className={getControlClassName(false)}
            >
              <option value="MIX">Mix across Service 1, 2 &amp; 3</option>
              <option value="S1">Service 1 only</option>
              <option value="S2">Service 2 only</option>
              <option value="S3">Service 3 only</option>
            </select>
          </Field>

          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              loading={busyKey === "leads-1"}
              disabled={Boolean(busyKey)}
              onClick={() => runParallelLeads(1)}
            >
              Generate a test lead
            </Button>
            <Button
              variant="primary"
              loading={busyKey === "leads-10"}
              disabled={Boolean(busyKey)}
              onClick={() => runParallelLeads(10)}
            >
              Generate 10 leads simultaneously
            </Button>
            <Button
              variant="primary"
              loading={busyKey === "leads-20"}
              disabled={Boolean(busyKey)}
              onClick={() => runParallelLeads(20)}
            >
              Generate 20 leads simultaneously
            </Button>
          </div>
        </section>

        {/* 2. Payments */}
        <section className="space-y-4 rounded-xl border border-[#D1D5DB] bg-white p-5 shadow-[0_12px_30px_rgba(17,24,39,0.06)]">
          <div className="border-b border-[#E5E7EB] pb-3">
            <h2 className="text-base font-bold text-[#111827]">2. Payments</h2>
            <p className="mt-0.5 text-xs text-[#4B5563]">
              Creates a PENDING payment record via POST /api/subscribe. Quotas
              only reset when a signed success webhook arrives.
            </p>
          </div>

          <div className="flex flex-wrap items-end gap-3">
            <Field
              id="payment-provider"
              label="Provider"
              className="min-w-[180px] flex-1"
            >
              <select
                id="payment-provider"
                value={selectedProviderCode}
                onChange={(e) => setSelectedProviderCode(e.target.value)}
                className={getControlClassName(false)}
              >
                {(providers.length > 0
                  ? providers
                  : Array.from({ length: 8 }, (_, i) => ({
                      code: `P${i + 1}`,
                      name: `Provider ${i + 1}`,
                      usedQuota: 0,
                      monthlyQuota: 10,
                    }))
                ).map((p) => (
                  <option key={p.code} value={p.code}>
                    {p.name} ({p.code}) — {p.usedQuota}/{p.monthlyQuota} used
                  </option>
                ))}
              </select>
            </Field>

            <Button
              loading={busyKey === "subscribe"}
              disabled={Boolean(busyKey)}
              onClick={handleCreatePayment}
            >
              Create pending payment
            </Button>
          </div>

          {recentPayments.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-[#4B5563]">
                Recent payments ({recentPayments.length})
              </p>
              <ul className="max-h-32 space-y-1 overflow-y-auto rounded-lg border border-[#D1D5DB] bg-[#F9FAFB] p-2 text-xs">
                {recentPayments.slice(0, 6).map((pay) => (
                  <li
                    key={pay.id}
                    className="flex flex-wrap items-center justify-between gap-2"
                  >
                    <span className="font-mono text-[#111827]">
                      {pay.providerCode} · {pay.id.slice(-8)}
                    </span>
                    <StatusLabel
                      tone={
                        pay.status === "SUCCEEDED"
                          ? "success"
                          : pay.status === "FAILED"
                            ? "error"
                            : "warning"
                      }
                      label={pay.status}
                    />
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        {/* 3. Webhooks */}
        <section className="space-y-4 rounded-xl border border-[#D1D5DB] bg-white p-5 shadow-[0_12px_30px_rgba(17,24,39,0.06)]">
          <div className="border-b border-[#E5E7EB] pb-3">
            <h2 className="text-base font-bold text-[#111827]">3. Webhooks</h2>
            <p className="mt-0.5 text-xs text-[#4B5563]">
              Server signs test payloads with WEBHOOK_SECRET (never exposed to
              the browser) and calls POST /api/webhook/payment-success.
            </p>
          </div>

          <Field id="webhook-payment" label="Target payment">
            <select
              id="webhook-payment"
              value={selectedPaymentId}
              onChange={(e) => setSelectedPaymentId(e.target.value)}
              className={getControlClassName(false)}
            >
              {recentPayments.length === 0 ? (
                <option value="">Create a pending payment first...</option>
              ) : (
                recentPayments.map((pay) => (
                  <option key={pay.id} value={pay.id}>
                    {pay.providerCode} · {pay.status} · {pay.id.slice(-8)}
                  </option>
                ))
              )}
            </select>
          </Field>

          <div className="flex flex-wrap gap-2">
            <Button
              variant="primary"
              loading={busyKey === "wh-succeed"}
              disabled={Boolean(busyKey) || !selectedPaymentId}
              onClick={() => handleWebhookDispatch("succeed")}
            >
              Simulate successful payment
            </Button>
            <Button
              variant="secondary"
              loading={busyKey === "wh-fail"}
              disabled={Boolean(busyKey) || !selectedPaymentId}
              onClick={() => handleWebhookDispatch("fail")}
            >
              Simulate failed payment
            </Button>
            <Button
              variant="secondary"
              loading={busyKey === "wh-duplicate"}
              disabled={Boolean(busyKey) || !duplicateTarget}
              onClick={() => handleWebhookDispatch("duplicate")}
            >
              Trigger duplicate webhook
            </Button>
            <Button
              variant="danger"
              loading={busyKey === "wh-invalid_signature"}
              disabled={Boolean(busyKey)}
              onClick={() => handleWebhookDispatch("invalid_signature")}
            >
              Test invalid signature
            </Button>
          </div>

          {duplicateTarget && (
            <p className="font-mono text-xs text-[#4B5563]">
              Event ready for duplicate replay:{" "}
              <strong className="text-[#111827]">
                {duplicateTarget.eventId}
              </strong>
            </p>
          )}
        </section>

        {/* 4. Recovery & Controls */}
        <section className="space-y-4 rounded-xl border border-[#D1D5DB] bg-white p-5 shadow-[0_12px_30px_rgba(17,24,39,0.06)]">
          <div className="border-b border-[#E5E7EB] pb-3">
            <h2 className="text-base font-bold text-[#111827]">
              4. Recovery &amp; demo controls
            </h2>
            <p className="mt-0.5 text-xs text-[#4B5563]">
              Toggle simulated email failures, retry pending leads or failed
              notifications without duplicating assignments, or reset demo data.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#D1D5DB] bg-[#F9FAFB] p-3">
            <div>
              <p className="text-sm font-semibold text-[#111827]">
                Force email notification failure
              </p>
              <p className="text-xs text-[#4B5563]">
                Stored in MongoDB so lead assignments succeed while emails fail.
              </p>
            </div>
            <Button
              variant={state?.forceNotificationFailure ? "danger" : "secondary"}
              size="sm"
              loading={busyKey.startsWith("toggleNotificationFailure")}
              disabled={Boolean(busyKey)}
              onClick={() =>
                handleAdminAction(
                  {
                    action: "toggleNotificationFailure",
                    enabled: !state?.forceNotificationFailure,
                  },
                  "Recovery",
                  "Toggle notification failure switch"
                )
              }
            >
              {state?.forceNotificationFailure
                ? "Failure switch: ON"
                : "Failure switch: OFF"}
            </Button>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              variant="primary"
              loading={busyKey === "retryAll-all"}
              disabled={Boolean(busyKey)}
              onClick={() =>
                handleAdminAction(
                  { action: "retryAll" },
                  "Recovery",
                  "Retry failed allocations and notifications"
                )
              }
            >
              Retry failed allocations / notifications
            </Button>
            <Button
              variant="secondary"
              loading={busyKey === "retryNotifications-all"}
              disabled={Boolean(busyKey)}
              onClick={() =>
                handleAdminAction(
                  { action: "retryNotifications" },
                  "Recovery",
                  "Retry notifications only"
                )
              }
            >
              Retry notifications ({failedNotifications.length})
            </Button>
          </div>

          {/* In-page confirmation for Reset Demo Data */}
          <div className="border-t border-[#E6EBF2] pt-3">
            {!confirmReset ? (
              <Button
                variant="danger"
                size="sm"
                disabled={Boolean(busyKey)}
                onClick={() => setConfirmReset(true)}
              >
                Reset demo data
              </Button>
            ) : (
              <Notice
                tone="warning"
                title="Confirm demo reset"
              >
                <p>
                  This clears all leads, assignments, notifications, payments,
                  and webhook logs, and resets all 8 providers to 0 of 10 used.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button
                    variant="danger"
                    size="sm"
                    loading={busyKey === "resetDemoData-all"}
                    onClick={() =>
                      handleAdminAction(
                        { action: "resetDemoData" },
                        "Recovery",
                        "Reset demo data"
                      )
                    }
                  >
                    Yes, reset everything
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={Boolean(busyKey)}
                    onClick={() => setConfirmReset(false)}
                  >
                    Cancel
                  </Button>
                </div>
              </Notice>
            )}
          </div>
        </section>
      </div>

      {/* Action Result Log */}
      <section className="space-y-3 rounded-xl border border-[#D1D5DB] bg-white p-5 shadow-[0_12px_30px_rgba(17,24,39,0.06)]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-[#111827]">Action log</h2>
          {actionLog.length > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setActionLog([])}
            >
              Clear log
            </Button>
          )}
        </div>

        <DataTable
          columns={logColumns}
          rows={actionLog}
          getRowKey={(row) => row.id}
          emptyMessage="Run any action above to inspect the live outcome here."
        />
      </section>

      {/* Provider Quotas & Active Toggles */}
      <section className="space-y-4 rounded-xl border border-[#D1D5DB] bg-white p-5 shadow-[0_12px_30px_rgba(17,24,39,0.06)]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-[#111827]">
            Provider quotas &amp; active controls
          </h2>
          {state?.services && (
            <p className="tabular font-mono text-xs text-[#4B5563]">
              Cursors:{" "}
              {state.services
                .map((s) => `${s.code}=${s.rotationCursor}`)
                .join(" · ")}
            </p>
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {providers.map((prov) => (
            <div
              key={prov.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#D1D5DB] bg-[#F9FAFB] p-3"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-bold text-[#111827]">
                    {prov.name} ({prov.code})
                  </span>
                  <StatusLabel
                    tone={prov.isActive ? "success" : "error"}
                    label={prov.isActive ? "Active" : "Inactive"}
                  />
                  <StatusLabel
                    tone={
                      prov.subscriptionStatus === "ACTIVE" ? "info" : "neutral"
                    }
                    label={`Subscription: ${
                      prov.subscriptionStatus === "ACTIVE"
                        ? "Active"
                        : "Inactive"
                    }`}
                  />
                  <span className="tabular text-xs text-[#4B5563]">
                    Lifetime: {prov.totalLeadsReceived}
                  </span>
                </div>
                <QuotaSlots
                  used={prov.usedQuota}
                  total={prov.monthlyQuota}
                  compact
                />
              </div>

              <Button
                variant="secondary"
                size="sm"
                loading={busyKey === `toggleProviderActive-${prov.code}`}
                disabled={Boolean(busyKey)}
                onClick={() =>
                  handleAdminAction(
                    {
                      action: "toggleProviderActive",
                      providerCode: prov.code,
                      isActive: !prov.isActive,
                    },
                    "Providers",
                    `Set ${prov.code} ${!prov.isActive ? "active" : "inactive"}`
                  )
                }
              >
                {prov.isActive ? "Deactivate" : "Activate"}
              </Button>
            </div>
          ))}
        </div>
      </section>

      {/* Pending Lead Allocations + Failed Notifications + Recent Webhook Logs */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="space-y-3 rounded-xl border border-[#D1D5DB] bg-white p-5 shadow-[0_12px_30px_rgba(17,24,39,0.06)]">
          <h2 className="text-base font-bold text-[#111827]">
            Pending lead allocations ({pendingLeads.length})
          </h2>

          {pendingLeads.length === 0 ? (
            <p className="rounded-lg border border-dashed border-[#D1D5DB] bg-[#F9FAFB] p-4 text-center text-xs text-[#4B5563]">
              No pending leads in queue.
            </p>
          ) : (
            <ul className="space-y-2">
              {pendingLeads.map((lead) => (
                <li
                  key={lead.id}
                  className="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-[#A15C00]/35 bg-[#FDF6EB] p-3 text-xs"
                >
                  <div className="space-y-1">
                    <p className="font-semibold text-[#111827]">
                      {lead.customerName} ·{" "}
                      <span className="font-mono">{lead.mobile}</span> (
                      {lead.serviceCode})
                    </p>
                    <p className="text-[#A15C00]">{lead.pendingReason}</p>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    loading={busyKey === `retryLead-${lead.id}`}
                    disabled={Boolean(busyKey)}
                    onClick={() =>
                      handleAdminAction(
                        { action: "retryLead", leadId: lead.id },
                        "Recovery",
                        `Retry lead ${lead.mobile}`
                      )
                    }
                  >
                    Retry
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="space-y-3 rounded-xl border border-[#D1D5DB] bg-white p-5 shadow-[0_12px_30px_rgba(17,24,39,0.06)]">
          <h2 className="text-base font-bold text-[#111827]">
            Failed / pending emails ({failedNotifications.length}) &amp; webhook
            logs
          </h2>

          {failedNotifications.length === 0 ? (
            <p className="rounded-lg border border-dashed border-[#D1D5DB] bg-[#F9FAFB] p-3 text-center text-xs text-[#4B5563]">
              All email notifications delivered.
            </p>
          ) : (
            <ul className="max-h-44 space-y-1.5 overflow-y-auto text-xs">
              {failedNotifications.map((n) => (
                <li
                  key={n.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded border border-[#B42318]/35 bg-[#FDF2F2] px-3 py-2 text-[#111827]"
                >
                  <span>
                    {n.providerCode} ({n.recipientEmail}) · lead {n.leadMobile}
                  </span>
                  <StatusLabel
                    tone="error"
                    label={`${n.status} (${n.attempts} tries)`}
                  />
                </li>
              ))}
            </ul>
          )}

          {recentWebhookLogs.length > 0 && (
            <div className="space-y-1.5 pt-2">
              <p className="text-xs font-semibold text-[#111827]">
                Recent webhook logs
              </p>
              <ul className="max-h-40 space-y-1.5 overflow-y-auto text-xs">
                {recentWebhookLogs.slice(0, 8).map((log) => (
                  <li
                    key={log.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded border border-[#D1D5DB] bg-[#F9FAFB] px-3 py-2"
                  >
                    <span className="text-[#4B5563]">
                      {log.eventId ? `${log.eventId}: ` : ""}
                      {log.reason}
                    </span>
                    <StatusLabel
                      tone={
                        log.outcome === "ACCEPTED"
                          ? "success"
                          : log.outcome === "DUPLICATE"
                            ? "warning"
                            : "error"
                      }
                      label={log.outcome}
                    />
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
