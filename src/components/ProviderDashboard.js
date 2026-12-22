"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Button from "@/components/ui/Button";
import DataTable from "@/components/ui/DataTable";
import Field, { getControlClassName } from "@/components/ui/Field";
import Notice from "@/components/ui/Notice";
import Pagination from "@/components/ui/Pagination";
import QuotaSlots from "@/components/ui/QuotaSlots";
import StatusLabel from "@/components/ui/StatusLabel";

const POLL_INTERVAL_MS = 3000;
const HIGHLIGHT_DURATION_MS = 4000;

function formatDateTime(iso) {
  if (!iso) return "-";
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  }).format(new Date(iso));
}

function formatTimeOnly(iso) {
  if (!iso) return "-";
  return new Intl.DateTimeFormat("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    timeZone: "Asia/Kolkata",
  }).format(new Date(iso));
}

function ProviderSection({
  prov,
  newLeadIds,
  newSlotsCount,
  onPageChange,
}) {
  const columns = useMemo(
    () => [
      {
        key: "customerName",
        label: "Customer",
        render: (lead) => (
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-[#F8FAFC]">
              {lead.customerName}
            </span>
            {newLeadIds.has(lead.assignmentId) && (
              <StatusLabel tone="info" label="New" />
            )}
          </div>
        ),
      },
      {
        key: "mobile",
        label: "Mobile",
        cellClassName: "font-mono tabular whitespace-nowrap",
      },
      {
        key: "city",
        label: "City",
        cellClassName: "whitespace-nowrap",
      },
      {
        key: "serviceName",
        label: "Service type",
        render: (lead) => (
          <span className="inline-block rounded border border-[#475569] bg-[#1E293B] px-2 py-0.5 text-xs font-medium text-[#F8FAFC] whitespace-nowrap">
            {lead.serviceName}
          </span>
        ),
      },
      {
        key: "description",
        label: "Description",
        cellClassName: "max-w-xs text-[#CBD5E1]",
      },
      {
        key: "receivedAt",
        label: "Date received",
        cellClassName: "tabular whitespace-nowrap text-[#CBD5E1]",
        render: (lead) => formatDateTime(lead.receivedAt),
      },
    ],
    [newLeadIds]
  );

  return (
    <section
      aria-labelledby={`provider-heading-${prov.code}`}
      className="space-y-4 rounded-xl border border-[#1E293B] bg-[#0F172A] p-5 shadow-[0_12px_30px_rgba(2,6,23,0.45)]"
    >
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#1E293B] pb-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h2
              id={`provider-heading-${prov.code}`}
              className="text-lg font-bold text-[#F8FAFC]"
            >
              {prov.name}
            </h2>
            <span className="rounded border border-[#475569] bg-[#1E293B] px-2 py-0.5 font-mono text-xs font-semibold text-[#F8FAFC]">
              {prov.code}
            </span>
            <StatusLabel
              tone={prov.isActive ? "success" : "error"}
              label={prov.isActive ? "Active" : "Inactive"}
            />
          </div>

          <p className="text-xs text-[#CBD5E1]">
            Services offered:{" "}
            <span className="font-medium text-[#F8FAFC]">
              {prov.servicesOffered
                .map(
                  (s) =>
                    `${s.name} (${
                      s.role === "MANDATORY" ? "Mandatory" : "Pool"
                    })`
                )
                .join(", ")}
            </span>
          </p>
        </div>

        <QuotaSlots
          used={prov.usedQuota}
          total={prov.monthlyQuota}
          newlyFilledCount={newSlotsCount}
        />
      </div>

      {/* Required quota & lifetime metrics */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-lg border border-[#334155] bg-[#1E293B] px-3.5 py-2.5">
          <p className="text-xs text-[#CBD5E1]">Monthly lead quota</p>
          <p className="tabular mt-0.5 text-lg font-bold text-[#F8FAFC]">
            {prov.monthlyQuota}
          </p>
        </div>
        <div className="rounded-lg border border-[#334155] bg-[#1E293B] px-3.5 py-2.5">
          <p className="text-xs text-[#CBD5E1]">Total leads received</p>
          <p className="tabular mt-0.5 text-lg font-bold text-[#F8FAFC]">
            {prov.totalLeadsReceived}
          </p>
        </div>
        <div
          className={`rounded-lg border px-3.5 py-2.5 ${
            prov.remainingQuota === 0
              ? "border-[#FBBF24]/40 bg-[#78350F]/45"
              : "border-[#34D399]/40 bg-[#064E3B]/45"
          }`}
        >
          <p className="text-xs text-[#CBD5E1]">Remaining quota</p>
          <p
            className={`tabular mt-0.5 text-lg font-bold ${
              prov.remainingQuota === 0 ? "text-[#FDE68A]" : "text-[#6EE7B7]"
            }`}
          >
            {prov.remainingQuota}
          </p>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-[#F8FAFC]">
            Received leads{" "}
            <span className="tabular font-normal text-[#CBD5E1]">
              ({prov.pagination.totalMatching})
            </span>
          </h3>
          <span className="tabular font-mono text-xs text-[#CBD5E1]">
            Period: {prov.quotaPeriod}
          </span>
        </div>

        <DataTable
          columns={columns}
          rows={prov.leads}
          getRowKey={(lead) => lead.assignmentId}
          getRowClassName={(lead) =>
            newLeadIds.has(lead.assignmentId) ? "bg-[#134E4A]/55" : ""
          }
          emptyMessage="No matching leads received for this provider."
        />

        <Pagination
          page={prov.pagination.page}
          totalPages={prov.pagination.totalPages}
          totalItems={prov.pagination.totalMatching}
          onPageChange={(nextPage) => onPageChange(prov.code, nextPage)}
        />
      </div>
    </section>
  );
}

export default function ProviderDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [service, setService] = useState("ALL");
  const [limit, setLimit] = useState(5);
  const [providerPages, setProviderPages] = useState({});
  const [selectedCode, setSelectedCode] = useState("P1");
  const [showAll, setShowAll] = useState(false);
  const [isTabVisible, setIsTabVisible] = useState(true);
  const [newLeadIds, setNewLeadIds] = useState(() => new Set());
  const [newSlotsByCode, setNewSlotsByCode] = useState({});

  const abortRef = useRef(null);
  const snapshotRef = useRef({
    filterKey: null,
    seenLeadIds: new Set(),
    usedByCode: new Map(),
  });
  const highlightTimerRef = useRef(null);

  const filterKey = useMemo(
    () =>
      JSON.stringify({
        search: search.trim(),
        service,
        limit,
        providerPages,
      }),
    [search, service, limit, providerPages]
  );

  const fetchDashboard = useCallback(async () => {
    if (abortRef.current) {
      abortRef.current.abort();
    }
    const controller = new AbortController();
    abortRef.current = controller;

    const params = new URLSearchParams();
    if (search.trim()) params.set("search", search.trim());
    if (service !== "ALL") params.set("service", service);
    params.set("limit", String(limit));

    const pageEntries = Object.entries(providerPages).filter(([, p]) => p > 1);
    if (pageEntries.length > 0) {
      params.set(
        "pages",
        pageEntries.map(([code, p]) => `${code}:${p}`).join(",")
      );
    }

    try {
      const res = await fetch(`/api/dashboard?${params.toString()}`, {
        cache: "no-store",
        signal: controller.signal,
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to fetch dashboard data.");
      }

      // Detect newly arrived leads & increased quota slots only across background polls
      // for the same filterKey (never on initial mount or user filter changes).
      const prev = snapshotRef.current;
      const incomingIds = new Set();
      const incomingUsed = new Map();
      const detectedLeadIds = new Set();
      const detectedSlotDeltas = {};

      for (const prov of json.providers || []) {
        incomingUsed.set(prov.code, prov.usedQuota);
        for (const lead of prov.leads || []) {
          incomingIds.add(lead.assignmentId);
          if (
            prev.filterKey === filterKey &&
            !prev.seenLeadIds.has(lead.assignmentId)
          ) {
            detectedLeadIds.add(lead.assignmentId);
          }
        }
        if (prev.filterKey === filterKey) {
          const prevUsed = prev.usedByCode.get(prov.code) ?? prov.usedQuota;
          if (prov.usedQuota > prevUsed) {
            detectedSlotDeltas[prov.code] = prov.usedQuota - prevUsed;
          }
        }
      }

      snapshotRef.current = {
        filterKey,
        seenLeadIds: incomingIds,
        usedByCode: incomingUsed,
      };

      if (
        detectedLeadIds.size > 0 ||
        Object.keys(detectedSlotDeltas).length > 0
      ) {
        setNewLeadIds(detectedLeadIds);
        setNewSlotsByCode(detectedSlotDeltas);
        if (highlightTimerRef.current) {
          clearTimeout(highlightTimerRef.current);
        }
        highlightTimerRef.current = setTimeout(() => {
          setNewLeadIds(new Set());
          setNewSlotsByCode({});
        }, HIGHLIGHT_DURATION_MS);
      }

      setData(json);
      setError("");
      setLoading(false);
    } catch (err) {
      if (err.name !== "AbortError") {
        setError(err.message || "Unable to refresh dashboard.");
        setLoading(false);
      }
    }
  }, [search, service, limit, providerPages, filterKey]);

  // Fetch on mount & filter changes, and poll every 3s only when tab is visible.
  useEffect(() => {
    let cancelled = false;

    async function runFetch() {
      if (!cancelled) {
        await fetchDashboard();
      }
    }

    runFetch();

    function handleVisibility() {
      const visible = document.visibilityState === "visible";
      setIsTabVisible(visible);
      if (visible) {
        runFetch();
      }
    }

    document.addEventListener("visibilitychange", handleVisibility);

    const timer = setInterval(() => {
      if (document.visibilityState === "visible") {
        runFetch();
      }
    }, POLL_INTERVAL_MS);

    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", handleVisibility);
      clearInterval(timer);
      if (abortRef.current) {
        abortRef.current.abort();
      }
    };
  }, [fetchDashboard]);

  useEffect(() => {
    return () => {
      if (highlightTimerRef.current) {
        clearTimeout(highlightTimerRef.current);
      }
    };
  }, []);

  function handleSearchChange(e) {
    setSearch(e.target.value);
    setProviderPages({});
  }

  function handleServiceChange(e) {
    setService(e.target.value);
    setProviderPages({});
  }

  function handleLimitChange(e) {
    setLimit(Number(e.target.value));
    setProviderPages({});
  }

  function setPageForProvider(code, nextPage) {
    setProviderPages((prev) => ({
      ...prev,
      [code]: Math.max(1, nextPage),
    }));
  }

  const providers = data?.providers || [];
  const selectedProvider =
    providers.find((p) => p.code === selectedCode) || providers[0] || null;
  const visibleProviders = showAll
    ? providers
    : selectedProvider
      ? [selectedProvider]
      : [];

  return (
    <div className="space-y-6">
      {/* Live status + filter toolbar */}
      <div className="space-y-4 rounded-xl border border-[#1E293B] bg-[#0F172A] p-4 shadow-[0_12px_30px_rgba(2,6,23,0.45)] sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1E293B] pb-3">
          <div className="flex flex-wrap items-center gap-3">
            <StatusLabel
              tone={isTabVisible ? "success" : "warning"}
              label={
                isTabVisible
                  ? "Live polling · 3s"
                  : "Paused (tab hidden)"
              }
            />
            {data?.updatedAt && (
              <span className="tabular text-xs text-[#CBD5E1]">
                Last updated: {formatTimeOnly(data.updatedAt)}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant={showAll ? "primary" : "secondary"}
              size="sm"
              aria-pressed={showAll}
              onClick={() => setShowAll((prev) => !prev)}
            >
              {showAll ? "Showing all 8 providers" : "Show all 8"}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => fetchDashboard()}
            >
              Sync now
            </Button>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-4">
          <Field
            id="dashboard-search"
            label="Search leads"
            className="sm:col-span-2"
          >
            <input
              id="dashboard-search"
              type="text"
              value={search}
              onChange={handleSearchChange}
              placeholder="Customer name, mobile, city, or description"
              className={getControlClassName(false)}
            />
          </Field>

          <Field id="dashboard-service" label="Service filter">
            <select
              id="dashboard-service"
              value={service}
              onChange={handleServiceChange}
              className={getControlClassName(false)}
            >
              <option value="ALL">All services</option>
              <option value="S1">Service 1</option>
              <option value="S2">Service 2</option>
              <option value="S3">Service 3</option>
            </select>
          </Field>

          <Field id="dashboard-limit" label="Leads per page">
            <select
              id="dashboard-limit"
              value={limit}
              onChange={handleLimitChange}
              className={getControlClassName(false)}
            >
              <option value={5}>5 per provider</option>
              <option value={10}>10 per provider</option>
              <option value={20}>20 per provider</option>
            </select>
          </Field>
        </div>
      </div>

      {error && (
        <Notice tone="error" title="Could not refresh dashboard">
          <p>{error}</p>
        </Notice>
      )}

      {loading && !data ? (
        <div className="rounded-xl border border-[#1E293B] bg-[#0F172A] p-8 text-center text-sm text-[#CBD5E1] shadow-[0_12px_30px_rgba(2,6,23,0.45)]">
          Loading provider dispatch desk from MongoDB...
        </div>
      ) : (
        <>
          {/* Compact summary of all 8 providers with 10-slot capacity meters */}
          <section
            aria-label="All eight providers summary"
            className="rounded-xl border border-[#1E293B] bg-[#0F172A] p-4 shadow-[0_12px_30px_rgba(2,6,23,0.45)] sm:p-5"
          >
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[#F8FAFC]">
                Provider capacity overview (8)
              </h2>
              <p className="text-xs text-[#CBD5E1]">
                Select a provider to inspect its leads, or toggle Show all 8.
              </p>
            </div>

            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {providers.map((prov) => {
                const isSelected = !showAll && selectedProvider?.code === prov.code;
                return (
                  <button
                    key={prov.id}
                    type="button"
                    onClick={() => {
                      setSelectedCode(prov.code);
                      setShowAll(false);
                    }}
                    aria-pressed={isSelected}
                    className={`flex flex-col items-start gap-2 rounded-lg p-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14B8A6] ${
                      isSelected
                        ? "border-2 border-[#14B8A6] bg-[#134E4A]"
                        : "border border-[#334155] bg-[#1E293B] hover:border-[#475569] hover:bg-[#334155]/70"
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="text-sm font-bold text-[#F8FAFC]">
                        {prov.name}{" "}
                        <span className="font-mono text-xs font-medium text-[#CBD5E1]">
                          ({prov.code})
                        </span>
                      </span>
                      <StatusLabel
                        tone={prov.isActive ? "success" : "error"}
                        label={prov.isActive ? "Active" : "Inactive"}
                      />
                    </div>

                    <p className="text-xs text-[#CBD5E1]">
                      {prov.servicesOffered.map((s) => s.name).join(", ")}
                    </p>

                    <QuotaSlots
                      used={prov.usedQuota}
                      total={prov.monthlyQuota}
                      newlyFilledCount={newSlotsByCode[prov.code] || 0}
                      compact
                    />

                    <div className="tabular flex w-full items-center justify-between border-t border-[#334155] pt-2 text-xs text-[#CBD5E1]">
                      <span>Total: {prov.totalLeadsReceived}</span>
                      <span>Remaining: {prov.remainingQuota}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Focused provider detail OR all 8 provider sections */}
          <div className="space-y-6">
            {visibleProviders.map((prov) => (
              <ProviderSection
                key={prov.id}
                prov={prov}
                newLeadIds={newLeadIds}
                newSlotsCount={newSlotsByCode[prov.code] || 0}
                onPageChange={setPageForProvider}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
