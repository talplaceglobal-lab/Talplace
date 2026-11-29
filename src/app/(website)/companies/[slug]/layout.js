const API_URL = (
  process.env.API_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:5000"
).replace(/\/+$/, "");

function cleanDescription(value, fallback) {
  const description = String(value || fallback)
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (description.length <= 160) return description;

  const shortened = description.slice(0, 157);
  const lastSpace = shortened.lastIndexOf(" ");

  return `${shortened.slice(0, lastSpace > 0 ? lastSpace : 157).trimEnd()}...`;
}

function getLogoUrl(value) {
  if (!value) return null;

  try {
    const url = new URL(value, API_URL);

    if (url.protocol === "https:" || url.protocol === "http:") {
      return url.toString();
    }
  } catch {
    return null;
  }

  return null;
}

export async function generateMetadata({ params }) {
  const { slug } = await params;

  try {
    const response = await fetch(
      `${API_URL}/api/companies/public/${encodeURIComponent(slug)}?page=1&limit=1`,
      {
        method: "GET",
        headers: { Accept: "application/json" },
        cache: "no-store",
      }
    );

    if (!response.ok) {
      return {
        title: "Real Estate Company",
        description:
          "Discover real estate companies, property services and listings across Nigeria on TalPlace.",
        robots: {
          index: false,
          follow: true,
        },
      };
    }

    const data = await response.json();
    const company = data?.success ? data.company : null;

    if (!company) {
      return {
        title: "Real Estate Company",
        description:
          "Discover real estate companies, property services and listings across Nigeria on TalPlace.",
        robots: {
          index: false,
          follow: true,
        },
      };
    }

    const name = String(company.name || "Real Estate Company").trim();

    const location = [
      company.city,
      company.state,
      company.country,
    ]
      .filter(Boolean)
      .map((value) => String(value).trim())
      .filter(Boolean)
      .filter((value, index, array) => array.indexOf(value) === index)
      .join(", ");

    const companyDescription = String(company.description || "")
      .replace(/<[^>]*>/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .replace(/[.!?]+$/g, "");

    const descriptionParts = [
      companyDescription,
      location
        ? `Explore ${name} and its real estate services in ${location} on TalPlace.`
        : `Explore ${name} and its real estate services on TalPlace.`,
    ].filter(Boolean);

    const description = cleanDescription(
      descriptionParts.join(". ").replace(/\.\s*\./g, "."),
      `Discover ${name}, its real estate services and property listings on TalPlace.`
    );

    const logo = getLogoUrl(company.logoUrl);

    return {
      title: name,
      description,
      openGraph: {
        type: "website",
        title: name,
        description,
        ...(logo ? { images: [{ url: logo, alt: `${name} logo` }] } : {}),
      },
      twitter: {
        card: logo ? "summary_large_image" : "summary",
        title: name,
        description,
        ...(logo ? { images: [logo] } : {}),
      },
      robots: {
        index: true,
        follow: true,
      },
    };
  } catch (error) {
    console.error("Company metadata error:", error);

    return {
      title: "Real Estate Company",
      description:
        "Discover real estate companies, property services and listings across Nigeria on TalPlace.",
        robots: {
          index: false,
          follow: true,
        },
    };
  }
}

export default function CompanyLayout({ children }) {
  return children;
}



