"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const POLL_INTERVAL_MS = 3000;

function formatDateTime(iso) {
  if (!iso) return "-";
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  }).format(new Date(iso));
}

export default function ProviderDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [service, setService] = useState("ALL");
  const [limit, setLimit] = useState(5);
  const [providerPages, setProviderPages] = useState({});
  const [isTabVisible, setIsTabVisible] = useState(true);

  const abortRef = useRef(null);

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
        throw new Error(json.error || "Failed to fetch dashboard");
      }
      setData(json);
      setError("");
      setLoading(false);
    } catch (err) {
      if (err.name !== "AbortError") {
        setError(err.message || "Unable to refresh dashboard");
        setLoading(false);
      }
    }
  }, [search, service, limit, providerPages]);

  // Fetch immediately on mount and whenever filters or pagination change,
  // and poll every 3 seconds only while the browser tab is visible.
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

  return (
    <div className="space-y-6">
      {/* Filter & live polling status bar */}
      <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-medium">
            <span
              className={`inline-block h-2.5 w-2.5 rounded-full ${
                isTabVisible ? "bg-emerald-500 animate-pulse" : "bg-amber-400"
              }`}
            />
            <span className="text-zinc-700">
              {isTabVisible
                ? "Live updates active (polling every 3s)"
                : "Polling paused while tab is hidden"}
            </span>
          </div>

          <div className="flex items-center gap-3 text-xs text-zinc-500">
            {data?.updatedAt && (
              <span>Last synced: {formatDateTime(data.updatedAt)}</span>
            )}
            <button
              type="button"
              onClick={() => fetchDashboard()}
              className="rounded-md border border-zinc-300 px-2.5 py-1 font-medium text-zinc-700 hover:bg-zinc-50"
            >
              Sync Now
            </button>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-4">
          <div className="sm:col-span-2">
            <label
              htmlFor="dashboard-search"
              className="block text-xs font-medium text-zinc-600"
            >
              Search Leads (name, mobile, city, description)
            </label>
            <input
              id="dashboard-search"
              type="text"
              value={search}
              onChange={handleSearchChange}
              placeholder="Search leads across all providers..."
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-zinc-900 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="dashboard-service"
              className="block text-xs font-medium text-zinc-600"
            >
              Filter by Service
            </label>
            <select
              id="dashboard-service"
              value={service}
              onChange={handleServiceChange}
              className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm focus:border-zinc-900 focus:outline-none"
            >
              <option value="ALL">All Services</option>
              <option value="S1">Service 1</option>
              <option value="S2">Service 2</option>
              <option value="S3">Service 3</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="dashboard-limit"
              className="block text-xs font-medium text-zinc-600"
            >
              Leads Per Page
            </label>
            <select
              id="dashboard-limit"
              value={limit}
              onChange={handleLimitChange}
              className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm focus:border-zinc-900 focus:outline-none"
            >
              <option value={5}>5 per provider</option>
              <option value={10}>10 per provider</option>
              <option value={20}>20 per provider</option>
            </select>
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {error}
        </div>
      )}

      {loading && !data ? (
        <div className="rounded-xl border border-zinc-200 bg-white p-8 text-center text-sm text-zinc-500">
          Loading provider dashboard from MongoDB...
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          {data?.providers?.map((prov) => (
            <section
              key={prov.id}
              className="flex flex-col rounded-xl border border-zinc-200 bg-white p-5 shadow-sm"
            >
              {/* Provider header */}
              <div className="flex flex-wrap items-start justify-between gap-2 border-b border-zinc-100 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-bold text-zinc-900">
                      {prov.name}
                    </h2>
                    <span className="rounded bg-zinc-100 px-2 py-0.5 font-mono text-xs font-semibold text-zinc-700">
                      {prov.code}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                        prov.isActive
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-red-100 text-red-800"
                      }`}
                    >
                      {prov.isActive ? "Active" : "Inactive"}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-zinc-600">
                    Services offered:{" "}
                    <span className="font-medium text-zinc-800">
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

                <span className="rounded-md bg-zinc-50 px-2 py-1 font-mono text-[11px] text-zinc-500">
                  Period: {prov.quotaPeriod}
                </span>
              </div>

              {/* Quota metrics */}
              <div className="mt-4 grid grid-cols-3 gap-3 text-center">
                <div className="rounded-lg bg-zinc-50 p-2.5">
                  <p className="text-[11px] font-medium uppercase tracking-wide text-zinc-500">
                    Monthly Quota
                  </p>
                  <p className="mt-0.5 text-lg font-bold text-zinc-900">
                    {prov.monthlyQuota}
                  </p>
                </div>

                <div className="rounded-lg bg-zinc-50 p-2.5">
                  <p className="text-[11px] font-medium uppercase tracking-wide text-zinc-500">
                    Total Received
                  </p>
                  <p className="mt-0.5 text-lg font-bold text-zinc-900">
                    {prov.totalLeadsReceived}
                  </p>
                </div>

                <div
                  className={`rounded-lg p-2.5 ${
                    prov.remainingQuota === 0
                      ? "bg-amber-50 text-amber-900"
                      : "bg-emerald-50 text-emerald-900"
                  }`}
                >
                  <p className="text-[11px] font-medium uppercase tracking-wide opacity-80">
                    Remaining Quota
                  </p>
                  <p className="mt-0.5 text-lg font-bold">
                    {prov.remainingQuota}
                  </p>
                </div>
              </div>

              {/* Leads list */}
              <div className="mt-4 flex-1 space-y-2.5">
                <div className="flex items-center justify-between text-xs text-zinc-500">
                  <span className="font-semibold uppercase tracking-wide text-zinc-600">
                    Received Leads ({prov.pagination.totalMatching})
                  </span>
                  {prov.pagination.totalPages > 1 && (
                    <span>
                      Page {prov.pagination.page} of{" "}
                      {prov.pagination.totalPages}
                    </span>
                  )}
                </div>

                {prov.leads.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-zinc-200 p-4 text-center text-xs text-zinc-500">
                    No matching leads received yet.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {prov.leads.map((lead) => (
                      <li
                        key={lead.assignmentId}
                        className="rounded-lg border border-zinc-200 bg-zinc-50/70 p-3 text-xs"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-semibold text-zinc-900">
                            {lead.customerName}
                          </span>
                          <span className="rounded bg-zinc-200 px-2 py-0.5 font-medium text-zinc-800">
                            {lead.serviceName}
                          </span>
                        </div>
                        <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-zinc-600">
                          <span>
                            Mobile:{" "}
                            <span className="font-mono text-zinc-800">
                              {lead.mobile}
                            </span>
                          </span>
                          <span>City: {lead.city}</span>
                          <span>Date: {formatDateTime(lead.receivedAt)}</span>
                        </div>
                        <p className="mt-1.5 text-zinc-700">
                          {lead.description}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Per-provider pagination controls */}
              {prov.pagination.totalPages > 1 && (
                <div className="mt-4 flex items-center justify-between border-t border-zinc-100 pt-3 text-xs">
                  <button
                    type="button"
                    disabled={prov.pagination.page <= 1}
                    onClick={() =>
                      setPageForProvider(prov.code, prov.pagination.page - 1)
                    }
                    className="rounded-md border border-zinc-300 px-3 py-1 font-medium text-zinc-700 hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Previous
                  </button>
                  <span className="text-zinc-500">
                    Showing page {prov.pagination.page} /{" "}
                    {prov.pagination.totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={
                      prov.pagination.page >= prov.pagination.totalPages
                    }
                    onClick={() =>
                      setPageForProvider(prov.code, prov.pagination.page + 1)
                    }
                    className="rounded-md border border-zinc-300 px-3 py-1 font-medium text-zinc-700 hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              )}
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
