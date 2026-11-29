const API_URL = (
  process.env.API_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:5000"
).replace(/\/+$/, "");

function cleanText(value) {
  return String(value || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function truncate(value, maxLength = 160) {
  const text = cleanText(value);

  if (text.length <= maxLength) return text;

  return `${text.slice(0, maxLength - 3).trim()}...`;
}

function getPropertyImage(property) {
  const firstImage = Array.isArray(property.images)
    ? property.images[0]
    : null;

  const candidate =
    (typeof firstImage === "string" ? firstImage : firstImage?.url) ||
    property.featuredImage ||
    property.image;

  if (typeof candidate !== "string") return null;

  try {
    const url = new URL(candidate);
    return ["http:", "https:"].includes(url.protocol)
      ? url.toString()
      : null;
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }) {
  const { id } = await params;

  try {
    const response = await fetch(
      `${API_URL}/api/properties/${encodeURIComponent(id)}`,
      { cache: "no-store" }
    );

    if (!response.ok) {
      return {
        title: "Verified Property",
        description:
          "Explore verified property listings for sale and rent across Nigeria on TalPlace.",
        robots: { index: false, follow: true },
      };
    }

    const data = await response.json();
    const property = data.property || data.data?.property || data.data || data;

    if (
      !property ||
      !property.id ||
      (property.verified !== true && property.isVerified !== true)
    ) {
      return {
        title: "Verified Property",
        description:
          "Explore verified property listings for sale and rent across Nigeria on TalPlace.",
        robots: { index: false, follow: true },
      };
    }

    const propertyType = cleanText(
      property.propertyType || property.type || "Property"
    );

    const listingType = cleanText(property.listingType)
      .replaceAll("_", " ")
      .toLowerCase();

    const location = [
      property.city,
      property.state,
      property.country,
    ]
      .map(cleanText)
      .filter(Boolean)
      .filter((value, index, array) => array.indexOf(value) === index)
      .join(", ");

    const title = truncate(
      property.title ||
        `${propertyType}${listingType ? ` ${listingType}` : ""}${location ? ` in ${location}` : ""}`,
      100
    );

    const details = [
      Number(property.bedrooms) > 0
        ? `${property.bedrooms}-bedroom`
        : "",
      Number(property.bathrooms) > 0
        ? `${property.bathrooms}-bathroom`
        : "",
    ].filter(Boolean);

    const listingLabel =
      listingType === "sale"
        ? "for sale"
        : listingType === "rent"
          ? "for rent"
          : listingType
            ? `for ${listingType}`
            : "";

    const description = truncate(
      [
        `${details.length ? `${details.join(", ")} ` : ""}${propertyType.toLowerCase()}${listingLabel ? ` ${listingLabel}` : ""}${location ? ` in ${location}` : " in Nigeria"}.`,
        cleanText(property.description).replace(/[.!?]+$/g, ""),
        "Explore this verified property on TalPlace.",
      ]
        .filter(Boolean)
        .join(" ")
    );

    const image = getPropertyImage(property);

    return {
      title,
      description,
      openGraph: {
        type: "website",
        siteName: "TalPlace",
        title,
        description,
        ...(image ? { images: [{ url: image, alt: title }] } : {}),
      },
      twitter: {
        card: image ? "summary_large_image" : "summary",
        title,
        description,
        ...(image ? { images: [image] } : {}),
      },
      robots: {
        index: true,
        follow: true,
      },
    };
  } catch (error) {
    console.error("VERIFIED PROPERTY SEO METADATA ERROR:", error);

    return {
      title: "Verified Property",
      description:
        "Explore verified property listings for sale and rent across Nigeria on TalPlace.",
      robots: { index: false, follow: true },
    };
  }
}

export default function VerifiedPropertyLayout({ children }) {
  return children;
}
