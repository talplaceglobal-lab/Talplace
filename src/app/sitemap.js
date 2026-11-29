import { helpCategories } from "@/lib/help-center-data";

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.NODE_ENV !== "production"
    ? "http://localhost:3000"
    : "");

const API_URL = (
  process.env.API_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:5000"
).replace(/\/+$/, "");

export const dynamic = "force-dynamic";

function getBaseUrl() {
  if (!SITE_URL) return null;

  try {
    const url = new URL(SITE_URL);

    if (!["http:", "https:"].includes(url.protocol)) return null;

    const hostname = url.hostname.toLowerCase();

    if (
      process.env.NODE_ENV === "production" &&
      ["localhost", "127.0.0.1", "[::1]", "::1"].includes(hostname)
    ) {
      return null;
    }

    return url.origin;
  } catch {
    return null;
  }
}

function toValidDate(value) {
  if (!value) return undefined;

  const date = new Date(value);

  return Number.isNaN(date.getTime()) ? undefined : date;
}

async function fetchJson(path) {
  let lastError;

  for (let attempt = 1; attempt <= 2; attempt += 1) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);

    try {
      const response = await fetch(`${API_URL}${path}`, {
        headers: { Accept: "application/json" },
        next: { revalidate: 3600 },
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new Error(`Sitemap API request failed: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      lastError = error;

      if (attempt === 1) {
        console.warn(
          `Sitemap API request failed; retrying ${path}:`,
          error.message
        );
      }
    } finally {
      clearTimeout(timeout);
    }
  }

  throw lastError;
}

async function getPublicProperties(baseUrl) {
  const entries = [];
  const maxPages = 1000;

  try {
    const firstPage = await fetchJson("/api/properties?page=1&limit=50");

    if (!firstPage.success || !Array.isArray(firstPage.properties)) {
      throw new Error("Invalid public property API response.");
    }

    const totalPages = Math.min(
      Math.max(1, Number(firstPage.pagination?.totalPages) || 1),
      maxPages
    );

    const addProperties = (properties) => {
      for (const property of properties) {
        const identifier = property.slug || property.id;

        if (!identifier) continue;

        entries.push({
          url: `${baseUrl}/properties/${encodeURIComponent(identifier)}`,
          lastModified: toValidDate(
            property.updatedAt ||
            property.publishedAt ||
            property.createdAt
          ),
          changeFrequency: "weekly",
          priority: 0.8,
        });
      }
    };

    addProperties(firstPage.properties);

    for (let page = 2; page <= totalPages; page += 1) {
      const data = await fetchJson(
        `/api/properties?page=${page}&limit=50`
      );

      if (!data.success || !Array.isArray(data.properties)) break;

      addProperties(data.properties);
    }
  } catch (error) {
    console.error("Unable to add properties to sitemap:", error);
  }

  return entries;
}

async function getPaginatedPublicEntries({
  endpoint,
  collectionKey,
  baseUrl,
  buildEntry,
  label,
}) {
  const entries = [];
  const maxPages = 1000;

  try {
    const firstPage = await fetchJson(`${endpoint}?page=1&limit=50`);

    if (!firstPage.success || !Array.isArray(firstPage[collectionKey])) {
      throw new Error(`Invalid public ${label} API response.`);
    }

    const totalPages = Math.min(
      Math.max(1, Number(firstPage.pagination?.totalPages) || 1),
      maxPages
    );

    const addRecords = (records) => {
      for (const record of records) {
        const entry = buildEntry(record, baseUrl);
        if (entry) entries.push(entry);
      }
    };

    addRecords(firstPage[collectionKey]);

    for (let page = 2; page <= totalPages; page += 1) {
      const data = await fetchJson(`${endpoint}?page=${page}&limit=50`);

      if (!data.success || !Array.isArray(data[collectionKey])) break;

      addRecords(data[collectionKey]);
    }
  } catch (error) {
    console.error(`Unable to add ${label} to sitemap:`, error);
  }

  return entries;
}

async function getPublicBlogPosts(baseUrl) {
  try {
    const data = await fetchJson("/api/blog");

    if (!data.success || !Array.isArray(data.posts)) {
      throw new Error("Invalid public blog API response.");
    }

    return data.posts
      .filter((post) => post.slug)
      .map((post) => ({
        url: `${baseUrl}/blog/${encodeURIComponent(post.slug)}`,
        lastModified: toValidDate(post.updatedAt || post.date),
        changeFrequency: "monthly",
        priority: 0.7,
      }));
  } catch (error) {
    console.error("Unable to add blog posts to sitemap:", error);
    return [];
  }
}

function getHelpCenterEntries(baseUrl) {
  const entries = [];

  for (const category of helpCategories) {
    if (!category.slug) continue;

    entries.push({
      url: `${baseUrl}/help-center/${encodeURIComponent(category.slug)}`,
      changeFrequency: "monthly",
      priority: 0.5,
    });

    for (const article of category.articles || []) {
      if (!article.slug) continue;

      entries.push({
        url: `${baseUrl}/help-center/articles/${encodeURIComponent(article.slug)}`,
        changeFrequency: "monthly",
        priority: 0.5,
      });
    }
  }

  return entries;
}

export default async function sitemap() {
  const baseUrl = getBaseUrl();

  if (!baseUrl) return [];

  const staticRoutes = [
    { path: "", priority: 1.0, changeFrequency: "weekly" },
    { path: "/about", priority: 0.6, changeFrequency: "monthly" },
    { path: "/contact", priority: 0.6, changeFrequency: "monthly" },
    { path: "/careers", priority: 0.5, changeFrequency: "monthly" },

    { path: "/properties", priority: 0.9, changeFrequency: "daily" },
    { path: "/new-listings", priority: 0.8, changeFrequency: "daily" },
    {
      path: "/featured-properties",
      priority: 0.8,
      changeFrequency: "daily",
    },
    {
      path: "/verified-properties",
      priority: 0.8,
      changeFrequency: "daily",
    },
    { path: "/blog", priority: 0.8, changeFrequency: "daily" },
    { path: "/companies", priority: 0.7, changeFrequency: "weekly" },
    { path: "/find-agent", priority: 0.6, changeFrequency: "weekly" },
    { path: "/become-agent", priority: 0.5, changeFrequency: "monthly" },
    { path: "/help-center", priority: 0.5, changeFrequency: "weekly" },
    { path: "/privacy", priority: 0.3, changeFrequency: "yearly" },
    { path: "/terms", priority: 0.3, changeFrequency: "yearly" },
  ].map((route) => ({
    url: `${baseUrl}${route.path}`,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));

  const [
    properties,
    blogPosts,
    companies,
    agents,
  ] = await Promise.all([
    getPublicProperties(baseUrl),
    getPublicBlogPosts(baseUrl),
    getPaginatedPublicEntries({
      endpoint: "/api/companies/public",
      collectionKey: "companies",
      baseUrl,
      label: "approved companies",
      buildEntry: (company, url) =>
        company.slug
          ? {
              url: `${url}/companies/${encodeURIComponent(company.slug)}`,
              changeFrequency: "weekly",
              priority: 0.6,
            }
          : null,
    }),
    getPaginatedPublicEntries({
      endpoint: "/api/agents",
      collectionKey: "agents",
      baseUrl,
      label: "verified agents",
      buildEntry: (agent, url) =>
        agent.id
          ? {
              url: `${url}/agent/${encodeURIComponent(agent.id)}`,
              lastModified: toValidDate(agent.joined),
              changeFrequency: "weekly",
              priority: 0.6,
            }
          : null,
    }),
  ]);

  const entries = [
    ...staticRoutes,
    ...properties,
    ...blogPosts,
    ...companies,
    ...agents,
    ...getHelpCenterEntries(baseUrl),
  ];

  return Array.from(
    new Map(entries.map((entry) => [entry.url, entry])).values()
  );
}






