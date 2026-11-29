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

  return description.length > 160
    ? `${description.slice(0, 157).trim()}...`
    : description;
}

function getPropertyImage(property) {
  const candidates = [
    property.image,
    property.featuredImage,
    ...(Array.isArray(property.images) ? property.images : []),
    ...(Array.isArray(property.media) ? property.media : []),
  ];

  for (const item of candidates) {
    const value =
      typeof item === "string"
        ? item
        : item && typeof item === "object"
          ? item.url
          : "";

    if (!value) continue;

    try {
      const url = new URL(value);
      if (url.protocol === "https:" || url.protocol === "http:") {
        return url.toString();
      }
    } catch {
      continue;
    }
  }

  return null;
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
        title: "Featured Property",
        description:
          "Explore featured properties for sale and rent in Nigeria on TalPlace.",
        robots: {
          index: false,
          follow: true,
        },
      };
    }

    const result = await response.json();
    const property =
      result?.property ||
      result?.data?.property ||
      result?.data ||
      result;

    if (!property || typeof property !== "object") {
      throw new Error("Invalid property response");
    }

    const propertyType = String(
      property.type || property.propertyType || "Property"
    )
      .replaceAll("_", " ")
      .toLowerCase();

    const rawListingType = String(property.listingType || "").toLowerCase();

    const listingLabel =
      rawListingType === "sale"
        ? "for sale"
        : rawListingType === "rent"
          ? "for rent"
          : rawListingType.replaceAll("_", " ");

    const location = [
      property.city,
      property.state,
      property.country,
    ]
      .filter(Boolean)
      .map((value) => String(value).trim())
      .filter(Boolean)
      .filter((value, index, array) => array.indexOf(value) === index)
      .join(", ");

    const title = property.title || "Featured Property";

    const propertyDetails = [
      Number(property.bedrooms) > 0
        ? `${property.bedrooms}-bedroom`
        : null,
      Number(property.bathrooms) > 0
        ? `${property.bathrooms}-bathroom`
        : null,
    ].filter(Boolean);

    const propertySummary = [
      propertyDetails.join(", "),
      propertyType,
    ]
      .filter(Boolean)
      .join(" ");

    const originalDescription = String(
      property.description || ""
    ).trim();

    const description = cleanDescription(
      [
        `${propertySummary}${listingLabel ? ` ${listingLabel}` : ""} in ${location || "Nigeria"}.`,
        originalDescription.replace(/[.!?]+$/g, ""),
        "Explore this featured property on TalPlace.",
      ]
        .filter(Boolean)
        .join(" "),
      "Explore featured properties for sale and rent in Nigeria on TalPlace."
    );

    const image = getPropertyImage(property);

    return {
      title,
      description,
      openGraph: {
        type: "website",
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
    console.error("Featured property metadata error:", error);

    return {
      title: "Featured Property",
      description:
        "Explore featured properties for sale and rent in Nigeria on TalPlace.",
        robots: {
          index: false,
          follow: true,
        },
    };
  }
}

export default function FeaturedPropertyLayout({ children }) {
  return children;
}

