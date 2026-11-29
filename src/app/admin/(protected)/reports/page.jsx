"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Users,
  UserCheck,
  Building2,
  CalendarDays,
  ShieldCheck,
  TrendingUp,
  TrendingDown,
  Download,
  FileText,
  Clock3,
  CheckCircle2,
  XCircle,
  ChevronDown,
  BarChart3,
  PieChart as PieChartIcon,
  Activity,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

function StatCard({ item }) {
  const Icon = item.icon;

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-[#102033] sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            {item.title}
          </p>

          <h3 className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">
            {Number(item.value).toLocaleString("en-NG")}
          </h3>
        </div>

        <div className="rounded-xl bg-[#034361]/10 p-3 text-[#034361] dark:bg-[#D4AF37]/10 dark:text-[#D4AF37]">
          <Icon size={21} />
        </div>
      </div>

      <p className="mt-4 text-xs text-gray-500 dark:text-gray-400">
        Current platform total
      </p>
    </div>
  );
}

function ChartCard({ title, description, icon: Icon, children }) {
  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-[#102033] sm:p-5">
      <div className="mb-5 flex items-start gap-3">
        <div className="rounded-xl bg-[#034361]/10 p-2.5 text-[#034361] dark:bg-[#D4AF37]/10 dark:text-[#D4AF37]">
          <Icon size={20} />
        </div>
        <div>
          <h2 className="font-bold text-gray-900 dark:text-white">{title}</h2>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            {description}
          </p>
        </div>
      </div>
      {children}
    </section>
  );
}

function ActivityBadge({ status }) {
  const styles = {
    Pending:
      "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400",
    Approved:
      "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400",
    Scheduled:
      "bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400",
    Rejected:
      "bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-400",
    New: "bg-purple-50 text-purple-700 dark:bg-purple-500/10 dark:text-purple-400",
  };

  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${styles[status] || styles.New
        }`}
    >
      {status}
    </span>
  );
}

function downloadCsv(filename, rows) {
  const escapeCell = (value) => {
    const text = String(value ?? "");
    return `"${text.replace(/"/g, '""')}"`;
  };

  const csv = rows.map((row) => row.map(escapeCell).join(",")).join("\r\n");
  const blob = new Blob(["\uFEFF" + csv], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export default function AdminReportsPage() {

  const [period, setPeriod] = useState("6months");
  const [reportType, setReportType] = useState("overview");
  const [notice, setNotice] = useState("");

  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const periodLabels = {
    "30days": "Last 30 days",
    "3months": "Last 3 months",
    "6months": "Last 6 months",
    "12months": "Last 12 months",
  };

  useEffect(() => {
    let cancelled = false;

    async function fetchReport() {
      try {
        setLoading(true);
        setError("");

        const params = new URLSearchParams({
          period,
          type: reportType,
        });

        const response = await fetch(
          `${API_URL}/api/admin/reports?${params.toString()}`,
          {
            credentials: "include",
            headers: {
              Accept: "application/json",
            },
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || "Failed to load report data."
          );
        }

        if (!cancelled) {
          setReport(data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Failed to load report data.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    fetchReport();

    return () => {
      cancelled = true;
    };
  }, [period, reportType]);

  const stats = report?.stats;

  const reportStats = [
    {
      title: "Total users",
      value: stats?.totalUsers ?? 0,
      icon: Users,
    },
    {
      title: "Property listings",
      value: stats?.totalProperties ?? 0,
      icon: Building2,
    },
    {
      title: "Active agents",
      value: stats?.activeAgents ?? 0,
      icon: UserCheck,
    },
    {
      title: "Inspections",
      value: stats?.totalInspections ?? 0,
      icon: CalendarDays,
    },
  ];

  const displayedMonthlyData = report?.monthlyData ?? [];
  const listingData = report?.listingData ?? [];
  const verificationData = report?.verificationData ?? [];
  const activityData = report?.activityData ?? [];

  function exportReport() {
    if (!report) {
      setNotice("There is no report data available to export.");
      return;
    }

    const rows = [
      ["TALPLACE Platform Report"],
      ["Report period", periodLabels[period]],
      ["Report type", reportType],
      [],
      ["Metric", "Value"],
      ...reportStats.map((item) => [item.title, item.value]),
      [],
      ["Month", "New users", "Properties", "Inspections"],
      ...displayedMonthlyData.map((item) => [
        item.month,
        item.users,
        item.properties,
        item.inspections,
      ]),
      [],
      ["Listing category", "Count"],
      ...listingData.map((item) => [
        item.category,
        item.count,
      ]),
      [],
      ["Verification status", "Count", "Percentage"],
      ...verificationData.map((item) => [
        item.name,
        item.count,
        `${item.value}%`,
      ]),
      [],
      ["Recent activity", "Details", "Status", "Date"],
      ...activityData.map((item) => [
        item.title,
        item.detail,
        item.status,
        item.createdAt,
      ]),
    ];

    downloadCsv("talplace-report.csv", rows);
    setNotice("Report exported successfully.");
  }


  return (
    <div className="min-h-screen bg-gray-50 p-4 dark:bg-[#0b1727] sm:p-6 lg:p-8">
      <div className="mx-auto max-w-[1600px] space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-[#034361] dark:text-[#D4AF37]">
              ANALYTICS & INSIGHTS
            </p>
            <h1 className="mt-1 text-2xl font-bold text-gray-900 dark:text-white sm:text-3xl">
              Reports
            </h1>
            <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
              Track platform performance, listings, users, and inspections.
            </p>
          </div>

          <button
            onClick={exportReport}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#034361] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#02344b] dark:bg-[#D4AF37] dark:text-gray-950 dark:hover:bg-[#e5c34d] sm:w-auto"
          >
            <Download size={17} />
            Export report
          </button>
        </div>


        {loading && (
          <div className="rounded-xl border border-gray-200 bg-white p-5 text-sm text-gray-600 dark:border-white/10 dark:bg-[#102033] dark:text-gray-300">
            Loading report data...
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-300"
          >
            <p className="font-semibold">Unable to load reports</p>
            <p className="mt-1">{error}</p>

            <button
              type="button"
              onClick={() => {
                setPeriod((current) => current);
                setError("");
              }}
              className="mt-2 font-semibold underline"
            >
              Dismiss error
            </button>
          </div>
        )}

        {notice && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-300">
            <span>{notice}</span>
            <button onClick={() => setNotice("")} aria-label="Dismiss message">
              <XCircle size={17} />
            </button>
          </div>
        )}

        <div className="flex flex-col gap-3 rounded-2xl border border-gray-200 bg-white p-4 dark:border-white/10 dark:bg-[#102033] sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-bold text-gray-900 dark:text-white">
              Report overview
            </h2>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Choose a reporting period and report category.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="relative">
              <select
                value={period}
                onChange={(event) => setPeriod(event.target.value)}
                aria-label="Report period"
                className="w-full appearance-none rounded-xl border border-gray-200 bg-white py-3 pl-3 pr-10 text-sm text-gray-700 outline-none focus:border-[#034361] dark:border-white/10 dark:bg-[#0b1727] dark:text-gray-200 dark:focus:border-[#D4AF37]"
              >
                {Object.entries(periodLabels).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
              <ChevronDown
                size={16}
                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
              />
            </div>

            <div className="relative">
              <select
                value={reportType}
                onChange={(event) => setReportType(event.target.value)}
                aria-label="Report category"
                className="w-full appearance-none rounded-xl border border-gray-200 bg-white py-3 pl-3 pr-10 text-sm text-gray-700 outline-none focus:border-[#034361] dark:border-white/10 dark:bg-[#0b1727] dark:text-gray-200 dark:focus:border-[#D4AF37]"
              >
                <option value="overview">Platform overview</option>
                <option value="users">User activity</option>
                <option value="properties">Property listings</option>
                <option value="inspections">Inspections</option>
                <option value="verification">Verification</option>
              </select>
              <ChevronDown
                size={16}
                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
              />
            </div>
          </div>
        </div>

        {!loading && !error && report && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {reportStats.map((item) => (
              <StatCard key={item.title} item={item} />
            ))}
          </div>
        )}

        <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
          <div className="xl:col-span-2">
            <ChartCard
              title="Platform growth"
              description={`User registrations, listings, and inspections · ${periodLabels[period]}`}
              icon={Activity}
            >
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={displayedMonthlyData}
                    margin={{ top: 10, right: 10, left: -18, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="usersFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#034361" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#034361" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient
                        id="propertiesFill"
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                      >
                        <stop offset="5%" stopColor="#D4AF37" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#D4AF37" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke="#94a3b8"
                      strokeOpacity={0.2}
                    />
                    <XAxis
                      dataKey="month"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: "#94a3b8", fontSize: 12 }}
                    />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: "#94a3b8", fontSize: 12 }}
                    />
                    <Tooltip />
                    <Legend />
                    <Area
                      type="monotone"
                      dataKey="users"
                      name="New users"
                      stroke="#034361"
                      strokeWidth={2}
                      fill="url(#usersFill)"
                    />
                    <Area
                      type="monotone"
                      dataKey="properties"
                      name="Properties"
                      stroke="#D4AF37"
                      strokeWidth={2}
                      fill="url(#propertiesFill)"
                    />
                    <Area
                      type="monotone"
                      dataKey="inspections"
                      name="Inspections"
                      stroke="#10B981"
                      strokeWidth={2}
                      fill="transparent"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>
          </div>

          <ChartCard
            title="Verification overview"
            description="Distribution of verification decisions"
            icon={PieChartIcon}
          >
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={verificationData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="45%"
                    innerRadius={65}
                    outerRadius={95}
                    paddingAngle={4}
                  >
                    {verificationData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => [`${value}%`, "Requests"]} />
                  <Legend verticalAlign="bottom" />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>
        </div>

        <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
          <ChartCard
            title="Property listings by category"
            description="Number of listings in each category"
            icon={BarChart3}
          >
            <div className="h-[320px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={listingData}
                  margin={{ top: 10, right: 5, left: -18, bottom: 5 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#94a3b8"
                    strokeOpacity={0.2}
                  />
                  <XAxis
                    dataKey="category"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "#94a3b8", fontSize: 11 }}
                    interval={0}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "#94a3b8", fontSize: 12 }}
                  />
                  <Tooltip />
                  <Bar
                    dataKey="count"
                    name="Listings"
                    fill="#034361"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={42}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>

          <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-white/10 dark:bg-[#102033]">
            <div className="flex items-center gap-3 border-b border-gray-200 p-5 dark:border-white/10">
              <div className="rounded-xl bg-[#034361]/10 p-2.5 text-[#034361] dark:bg-[#D4AF37]/10 dark:text-[#D4AF37]">
                <Clock3 size={20} />
              </div>
              <div>
                <h2 className="font-bold text-gray-900 dark:text-white">
                  Recent activity
                </h2>
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  Latest platform events
                </p>
              </div>
            </div>

            <div className="divide-y divide-gray-100 dark:divide-white/5">
              {activityData.map((activity) => (
                <div
                  key={activity.id}
                  className="flex items-start gap-3 p-4 sm:p-5"
                >
                  <div className="mt-1 rounded-full bg-gray-100 p-2 text-gray-500 dark:bg-white/10 dark:text-gray-300">
                    <FileText size={16} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-gray-900 dark:text-white">
                      {activity.title}
                    </p>
                    <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                      {activity.detail}
                    </p>
                    <p className="mt-2 text-xs text-gray-400">
                      {activity.createdAt
                        ? new Date(activity.createdAt).toLocaleString("en-NG", {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })
                        : "Date unavailable"}
                    </p>
                  </div>
                  <ActivityBadge status={activity.status} />
                </div>
              ))}
            </div>
          </section>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-4 text-sm text-gray-600 dark:border-white/10 dark:bg-[#102033] dark:text-gray-300">
          <p className="font-semibold text-gray-900 dark:text-white">
            Live platform reporting
          </p>

          <p className="mt-1 leading-6">
            Reports are generated from platform records. Summary cards show
            current totals; growth charts show records created by calendar month.
            Listing and verification breakdowns reflect the categories and
            decisions stored in the database.
          </p>
        </div>
      </div>
    </div>
  );
}
