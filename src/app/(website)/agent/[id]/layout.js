import { notFound } from "next/navigation";

const API_URL = (
  process.env.API_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:5000"
).replace(/\/$/, "");

function cleanText(value) {
  return String(value || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/\s+/g, " ")
    .trim();
}

function getImageUrl(value) {
  if (!value) return undefined;

  try {
    const url = new URL(value, `${API_URL}/`);

    if (!["http:", "https:"].includes(url.protocol)) {
      return undefined;
    }

    return url.toString();
  } catch {
    return undefined;
  }
}

function createDescription(agent) {
  const name = cleanText(agent.name) || "Real Estate Agent";
  const agency = cleanText(agent.agencyName);
  const experience = cleanText(agent.experience);
  const about = cleanText(agent.description).replace(/[.!?]+$/g, "");

  const details = [
    agency ? `Works with ${agency}.` : "",
    experience ? `${experience} of experience.` : "",
    about ? `${about}.` : "",
  ].filter(Boolean);

  const description = [
    `Meet ${name}, a real estate agent on TalPlace.`,
    ...details,
    "Explore properties and connect with this agent.",
  ].join(" ");

  const normalized = description.replace(/\s+/g, " ").trim();

  if (normalized.length <= 160) return normalized;

  const shortened = normalized.slice(0, 157);
  const lastSpace = shortened.lastIndexOf(" ");

  return `${shortened.slice(0, lastSpace > 0 ? lastSpace : 157).trimEnd()}...`;
}

async function getAgent(id) {
  if (!id) return null;

  try {
    const response = await fetch(
      `${API_URL}/api/agents/${encodeURIComponent(id)}`,
      {
        headers: { Accept: "application/json" },
        cache: "no-store",
      }
    );

    if (!response.ok) return null;

    const data = await response.json();
    return data?.success && data?.agent ? data.agent : null;
  } catch (error) {
    console.error("Agent SEO metadata fetch failed:", error);
    return null;
  }
}

export async function generateMetadata({ params }) {
  const { id } = await params;
  const agent = await getAgent(id);

  if (!agent) {
    return {
      title: "Agent Profile",
      description: "Explore real estate agents on TalPlace.",
      robots: {
        index: false,
        follow: true,
      },
    };
  }

  const name = cleanText(agent.name) || "Real Estate Agent";
  const title = `${name} | Real Estate Agent`;
  const description = createDescription(agent);
  const image = getImageUrl(agent.avatar);

  return {
    title,
    description,
    robots: {
      index: true,
      follow: true,
    },
    openGraph: {
      type: "profile",
      title,
      description,
      ...(image ? { images: [{ url: image, alt: `${name} profile photo` }] } : {}),
    },
    twitter: {
      card: image ? "summary_large_image" : "summary",
      title,
      description,
      ...(image ? { images: [image] } : {}),
    },
  };
}

export default function AgentDetailLayout({ children }) {
  return children;
}


