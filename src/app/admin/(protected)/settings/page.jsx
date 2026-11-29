
"use client";

import { useEffect, useState } from "react";
import {
  Settings,
  Globe,
  Bell,
  ShieldCheck,
  Building2,
  Users,
  Save,
  RotateCcw,
  CheckCircle2,
  Mail,
  LockKeyhole,
  Image as ImageIcon,
  ChevronRight,
} from "lucide-react";

const initialSettings = {
  platformName: "TALPLACE",
  supportEmail: "support@talplace.com",
  supportPhone: "+234 800 000 0000",
  currency: "NGN",
  timezone: "Africa/Lagos",
  allowRegistration: true,
  requireEmailVerification: true,
  requireAgentVerification: true,
  autoApproveListings: false,
  allowShortlet: true,
  allowPropertyRent: true,
  allowPropertySale: true,
  maxImages: "10",
  maintenanceMode: false,
  emailNotifications: true,
  inspectionNotifications: true,
  messageNotifications: true,
  newUserAlerts: true,
  twoFactorAuth: false,
  sessionTimeout: "30",
};

const sections = [
  { id: "general", label: "General", icon: Globe },
  { id: "users", label: "Users & Registration", icon: Users },
  { id: "properties", label: "Property Listings", icon: Building2 },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "security", label: "Security", icon: ShieldCheck },
];

function SectionHeading({ title, description }) {
  return (
    <div className="mb-5">
      <h2 className="text-base font-bold text-gray-900 dark:text-white">
        {title}
      </h2>
      <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
        {description}
      </p>
    </div>
  );
}

function SettingRow({ title, description, children }) {
  return (
    <div className="flex flex-col gap-3 border-b border-gray-100 py-5 last:border-b-0 dark:border-white/10 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0 sm:max-w-[65%]">
        <p className="text-sm font-semibold text-gray-800 dark:text-gray-100">
          {title}
        </p>
        <p className="mt-1 text-xs leading-5 text-gray-500 dark:text-gray-400">
          {description}
        </p>
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

function Toggle({ checked, onChange, label, disabled = false }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition disabled:cursor-not-allowed disabled:opacity-50 ${
        checked ? "bg-[#034361]" : "bg-gray-300 dark:bg-gray-600"
      }`}
    >
      <span
        className={`inline-block h-4 w-4 rounded-full bg-white shadow transition-transform ${
          checked ? "translate-x-6" : "translate-x-1"
        }`}
      />
    </button>
  );
}

function TextField({
  label,
  value,
  onChange,
  type = "text",
  placeholder,
  disabled = false,
  min,
  max,
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
        {label}
      </span>
      <input
        type={type}
        value={value ?? ""}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        disabled={disabled}
        min={min}
        max={max}
        className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-900 outline-none transition focus:border-[#034361] focus:ring-2 focus:ring-[#034361]/10 disabled:cursor-not-allowed disabled:opacity-60 dark:border-white/10 dark:bg-[#0b1727] dark:text-white"
      />
    </label>
  );
}

function SelectField({ label, value, onChange, options, disabled = false }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
        {label}
      </span>
      <select
        value={value ?? ""}
        onChange={(event) => onChange(event.target.value)}
        disabled={disabled}
        className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-900 outline-none focus:border-[#034361] disabled:cursor-not-allowed disabled:opacity-60 dark:border-white/10 dark:bg-[#0b1727] dark:text-white"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

async function settingsRequest(path = "", options = {}) {
  const response = await fetch(`${API_URL}/api/admin/settings${path}`, {
    ...options,
    credentials: "include",
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok || data.success === false) {
    throw new Error(
      data.message || `Settings request failed (${response.status}).`
    );
  }

  return data;
}

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState(initialSettings);
  const [savedSettings, setSavedSettings] = useState(initialSettings);
  const [activeSection, setActiveSection] = useState("general");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadSettings() {
      setLoading(true);
      setError("");

      try {
        const data = await settingsRequest();

        if (!cancelled) {
          setSettings({
            ...initialSettings,
            ...data.settings,
            maxImages: String(data.settings.maxImages),
            sessionTimeout: String(data.settings.sessionTimeout),
          });

          setSavedSettings({
            ...initialSettings,
            ...data.settings,
            maxImages: String(data.settings.maxImages),
            sessionTimeout: String(data.settings.sessionTimeout),
          });
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Could not load platform settings.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadSettings();

    return () => {
      cancelled = true;
    };
  }, []);

  const updateSetting = (key, value) => {
    setSettings((current) => ({
      ...current,
      [key]: value,
    }));

    setSaved(false);
    setNotice("");
    setError("");
  };

  const handleSave = async (event) => {
    event.preventDefault();

    setSaving(true);
    setSaved(false);
    setError("");
    setNotice("");

    try {
      const payload = {
        ...settings,
        maxImages: Number(settings.maxImages),
        sessionTimeout: Number(settings.sessionTimeout),
      };

      const data = await settingsRequest("", {
        method: "PUT",
        body: JSON.stringify(payload),
      });

      const normalizedSettings = {
        ...initialSettings,
        ...data.settings,
        maxImages: String(data.settings.maxImages),
        sessionTimeout: String(data.settings.sessionTimeout),
      };

      setSettings(normalizedSettings);
      setSavedSettings(normalizedSettings);
      setSaved(true);
      setNotice(data.message || "Platform settings saved successfully.");
    } catch (err) {
      setError(err.message || "Could not save platform settings.");
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    setSettings({ ...savedSettings });
    setSaved(false);
    setError("");
    setNotice("Unsaved changes have been discarded.");
  };

  const busy = loading || saving;

  return (
    <div className="min-h-screen bg-gray-50 p-4 dark:bg-[#0b1422] sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="mb-2 flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
              <Settings size={16} />
              <span>Admin</span>
              <ChevronRight size={14} />
              <span>Settings</span>
            </div>

            <h1 className="text-2xl font-black tracking-tight text-gray-900 dark:text-white sm:text-3xl">
              Platform Settings
            </h1>

            <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
              Manage your TALPLACE platform configuration and preferences.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleReset}
              disabled={busy}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-semibold text-gray-700 transition hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-white/10 dark:bg-[#102033] dark:text-gray-200 dark:hover:bg-white/5"
            >
              <RotateCcw size={16} />
              Reset
            </button>

            <button
              type="submit"
              form="settings-form"
              disabled={busy}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#034361] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#02344b] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Save size={16} />
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </div>

        {loading && (
          <div className="mb-5 rounded-xl border border-gray-200 bg-white p-4 text-sm text-gray-600 dark:border-white/10 dark:bg-[#102033] dark:text-gray-300">
            Loading platform settings...
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300"
          >
            {error}
          </div>
        )}

        {notice && !error && (
          <div
            role="status"
            className="mb-5 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800 dark:border-green-900 dark:bg-green-950/30 dark:text-green-300"
          >
            {notice}
          </div>
        )}

        {saved && !notice && (
          <div className="mb-5 flex items-center gap-3 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800 dark:border-green-900 dark:bg-green-950/30 dark:text-green-300">
            <CheckCircle2 size={19} />
            Settings saved to the database successfully.
          </div>
        )}

        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[250px_minmax(0,1fr)]">
          <aside className="rounded-2xl border border-gray-200 bg-white p-3 dark:border-white/10 dark:bg-[#102033] lg:sticky lg:top-6">
            <div className="px-3 py-3">
              <p className="text-xs font-bold uppercase tracking-widest text-gray-400">
                Configuration
              </p>
            </div>

            <nav className="flex gap-2 overflow-x-auto lg:flex-col">
              {sections.map((section) => {
                const Icon = section.icon;
                const active = activeSection === section.id;

                return (
                  <button
                    type="button"
                    key={section.id}
                    onClick={() => setActiveSection(section.id)}
                    className={`flex shrink-0 items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold transition lg:w-full ${
                      active
                        ? "bg-[#034361]/10 text-[#034361] dark:bg-[#D4AF37]/10 dark:text-[#D4AF37]"
                        : "text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-white/5"
                    }`}
                  >
                    <Icon size={18} />
                    {section.label}
                    {active && (
                      <ChevronRight
                        size={15}
                        className="ml-auto hidden lg:block"
                      />
                    )}
                  </button>
                );
              })}
            </nav>

            <div className="mt-5 hidden rounded-xl bg-gray-50 p-4 dark:bg-[#0b1727] lg:block">
              <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-lg bg-[#034361]/10 text-[#034361] dark:text-[#D4AF37]">
                <ShieldCheck size={19} />
              </div>

              <p className="text-sm font-bold text-gray-800 dark:text-white">
                Admin Controls
              </p>

              <p className="mt-1 text-xs leading-5 text-gray-500 dark:text-gray-400">
                Restrict access to these settings to authorized administrators.
              </p>
            </div>
          </aside>

          <form
            id="settings-form"
            onSubmit={handleSave}
            className="min-w-0"
          >
            <fieldset disabled={busy} className="min-w-0">
              {/* GENERAL */}
              {activeSection === "general" && (
                <div className="space-y-6">
                  <section className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-white/10 dark:bg-[#102033] sm:p-7">
                    <SectionHeading
                      title="General Information"
                      description="Manage your platform identity and contact information."
                    />

                    <div className="mb-6 flex items-center gap-4 rounded-xl border border-gray-100 bg-gray-50 p-4 dark:border-white/10 dark:bg-[#0b1727]">
                      <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-[#034361] text-white">
                        <ImageIcon size={27} />
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="font-bold text-gray-900 dark:text-white">
                          {settings.platformName}
                        </p>
                        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                          Platform brand identity
                        </p>
                      </div>

                      <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-bold text-green-700 dark:bg-green-900/30 dark:text-green-300">
                        Active
                      </span>
                    </div>

                    <div className="grid gap-5 sm:grid-cols-2">
                      <TextField
                        label="Platform Name"
                        value={settings.platformName}
                        onChange={(value) => updateSetting("platformName", value)}
                      />

                      <TextField
                        label="Support Email"
                        type="email"
                        value={settings.supportEmail}
                        onChange={(value) => updateSetting("supportEmail", value)}
                      />

                      <TextField
                        label="Support Phone"
                        value={settings.supportPhone}
                        onChange={(value) => updateSetting("supportPhone", value)}
                      />

                      <SelectField
                        label="Default Currency"
                        value={settings.currency}
                        onChange={(value) => updateSetting("currency", value)}
                        options={[
                          { label: "Nigerian Naira (NGN)", value: "NGN" },
                          { label: "US Dollar (USD)", value: "USD" },
                          { label: "British Pound (GBP)", value: "GBP" },
                        ]}
                      />

                      <div className="sm:col-span-2">
                        <SelectField
                          label="Platform Timezone"
                          value={settings.timezone}
                          onChange={(value) => updateSetting("timezone", value)}
                          options={[
                            { label: "Africa/Lagos", value: "Africa/Lagos" },
                            { label: "UTC", value: "UTC" },
                            { label: "Europe/London", value: "Europe/London" },
                          ]}
                        />
                      </div>
                    </div>
                  </section>

                  <section className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-white/10 dark:bg-[#102033] sm:p-7">
                    <SectionHeading
                      title="Platform Availability"
                      description="Control whether users can access the platform."
                    />

                    <SettingRow
                      title="Maintenance Mode"
                      description="Temporarily disable normal platform access while maintenance is in progress."
                    >
                      <Toggle
                        label="Maintenance mode"
                        checked={settings.maintenanceMode}
                        onChange={(value) => updateSetting("maintenanceMode", value)}
                      />
                    </SettingRow>
                  </section>
                </div>
              )}

              {/* USERS */}
              {activeSection === "users" && (
                <section className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-white/10 dark:bg-[#102033] sm:p-7">
                  <SectionHeading
                    title="Users & Registration"
                    description="Control new accounts and verification requirements."
                  />

                  <SettingRow
                    title="Allow New Registrations"
                    description="Allow new agents, property owners, and property seekers to create accounts."
                  >
                    <Toggle
                      label="Allow new registrations"
                      checked={settings.allowRegistration}
                      onChange={(value) => updateSetting("allowRegistration", value)}
                    />
                  </SettingRow>

                  <SettingRow
                    title="Require Email Verification"
                    description="Require users to verify their email address before accessing restricted features."
                  >
                    <Toggle
                      label="Require email verification"
                      checked={settings.requireEmailVerification}
                      onChange={(value) => updateSetting("requireEmailVerification", value)}
                    />
                  </SettingRow>

                  <SettingRow
                    title="Require Agent Verification"
                    description="Require agent identity or professional verification before granting verified status."
                  >
                    <Toggle
                      label="Require agent verification"
                      checked={settings.requireAgentVerification}
                      onChange={(value) => updateSetting("requireAgentVerification", value)}
                    />
                  </SettingRow>
                </section>
              )}

              {/* PROPERTIES */}
              {activeSection === "properties" && (
                <section className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-white/10 dark:bg-[#102033] sm:p-7">
                  <SectionHeading
                    title="Property Listings"
                    description="Configure listing types, moderation, and image limits."
                  />

                  <SettingRow
                    title="Allow Rental Listings"
                    description="Allow property owners and agents to publish rental properties."
                  >
                    <Toggle
                      label="Allow rental listings"
                      checked={settings.allowPropertyRent}
                      onChange={(value) => updateSetting("allowPropertyRent", value)}
                    />
                  </SettingRow>

                  <SettingRow
                    title="Allow Properties for Sale"
                    description="Allow users to submit properties available for purchase."
                  >
                    <Toggle
                      label="Allow properties for sale"
                      checked={settings.allowPropertySale}
                      onChange={(value) => updateSetting("allowPropertySale", value)}
                    />
                  </SettingRow>

                  <SettingRow
                    title="Allow Short Lets"
                    description="Allow short-term accommodation listings."
                  >
                    <Toggle
                      label="Allow short lets"
                      checked={settings.allowShortlet}
                      onChange={(value) => updateSetting("allowShortlet", value)}
                    />
                  </SettingRow>

                  <SettingRow
                    title="Automatically Approve Listings"
                    description="When disabled, listings should be reviewed by an administrator before publication."
                  >
                    <Toggle
                      label="Automatically approve listings"
                      checked={settings.autoApproveListings}
                      onChange={(value) => updateSetting("autoApproveListings", value)}
                    />
                  </SettingRow>

                  <div className="max-w-sm pt-5">
                    <TextField
                      label="Maximum Images Per Listing"
                      type="number"
                      min="1"
                      max="50"
                      value={settings.maxImages}
                      onChange={(value) => updateSetting("maxImages", value)}
                    />
                    <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                      Choose how many images a user can attach to one listing.
                      The server accepts values from 1 to 50.
                    </p>
                  </div>
                </section>
              )}

              {/* NOTIFICATIONS */}
              {activeSection === "notifications" && (
                <section className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-white/10 dark:bg-[#102033] sm:p-7">
                  <SectionHeading
                    title="Notification Preferences"
                    description="Choose which platform events administrators should receive notifications about."
                  />

                  <SettingRow
                    title="Email Notifications"
                    description="Enable administrative notifications through email."
                  >
                    <Toggle
                      label="Email notifications"
                      checked={settings.emailNotifications}
                      onChange={(value) => updateSetting("emailNotifications", value)}
                    />
                  </SettingRow>

                  <SettingRow
                    title="Inspection Updates"
                    description="Receive alerts when inspections are requested, scheduled, or cancelled."
                  >
                    <Toggle
                      label="Inspection notifications"
                      checked={settings.inspectionNotifications}
                      onChange={(value) => updateSetting("inspectionNotifications", value)}
                    />
                  </SettingRow>

                  <SettingRow
                    title="Message Activity"
                    description="Receive alerts about relevant platform messaging activity."
                  >
                    <Toggle
                      label="Message notifications"
                      checked={settings.messageNotifications}
                      onChange={(value) => updateSetting("messageNotifications", value)}
                    />
                  </SettingRow>

                  <SettingRow
                    title="New User Alerts"
                    description="Notify administrators when new users register."
                  >
                    <Toggle
                      label="New user alerts"
                      checked={settings.newUserAlerts}
                      onChange={(value) => updateSetting("newUserAlerts", value)}
                    />
                  </SettingRow>

                  <div className="mt-5 flex items-start gap-3 rounded-xl bg-gray-50 p-4 dark:bg-[#0b1727]">
                    <Mail
                      size={19}
                      className="mt-0.5 shrink-0 text-[#034361] dark:text-[#D4AF37]"
                    />
                    <div>
                      <p className="text-sm font-semibold text-gray-800 dark:text-white">
                        Notification delivery
                      </p>
                      <p className="mt-1 text-xs leading-5 text-gray-500 dark:text-gray-400">
                        These preferences are stored in the database. Actual
                        email and push delivery still requires a notification
                        service and backend integration.
                      </p>
                    </div>
                  </div>
                </section>
              )}

              {/* SECURITY */}
              {activeSection === "security" && (
                <section className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-white/10 dark:bg-[#102033] sm:p-7">
                  <SectionHeading
                    title="Security & Access"
                    description="Configure security preferences for administrator accounts."
                  />

                  <SettingRow
                    title="Two-Factor Authentication"
                    description="Enable an additional verification step for administrator sign-ins. Actual enforcement requires authentication backend support."
                  >
                    <Toggle
                      label="Two-factor authentication"
                      checked={settings.twoFactorAuth}
                      onChange={(value) => updateSetting("twoFactorAuth", value)}
                    />
                  </SettingRow>

                  <div className="max-w-sm pt-5">
                    <SelectField
                      label="Session Timeout"
                      value={settings.sessionTimeout}
                      onChange={(value) => updateSetting("sessionTimeout", value)}
                      options={[
                        { label: "15 minutes", value: "15" },
                        { label: "30 minutes", value: "30" },
                        { label: "1 hour", value: "60" },
                        { label: "4 hours", value: "240" },
                      ]}
                    />

                    <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                      Intended inactivity limit for administrator sessions.
                    </p>
                  </div>

                  <div className="mt-6 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-900/50 dark:bg-amber-950/20">
                    <LockKeyhole
                      size={19}
                      className="mt-0.5 shrink-0 text-amber-700 dark:text-amber-400"
                    />
                    <p className="text-xs leading-5 text-amber-800 dark:text-amber-300">
                      These preferences are saved, but two-factor authentication
                      and session timeout must also be enforced by your
                      authentication backend.
                    </p>
                  </div>
                </section>
              )}
            </fieldset>

            <div className="mt-6 flex flex-col-reverse justify-end gap-3 sm:flex-row">
              <button
                type="button"
                onClick={handleReset}
                disabled={busy}
                className="rounded-xl border border-gray-200 bg-white px-5 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-white/10 dark:bg-[#102033] dark:text-gray-200"
              >
                Discard Changes
              </button>

              <button
                type="submit"
                disabled={busy}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#034361] px-6 py-3 text-sm font-bold text-white hover:bg-[#02344b] disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Save size={16} />
                {saving ? "Saving..." : "Save Settings"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
