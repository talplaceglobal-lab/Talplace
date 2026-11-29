const API_URL = (
  process.env.API_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:5000"
).replace(/\/+$/, "");

function getPropertyImage(property) {
  const firstImage = Array.isArray(property.images)
    ? property.images[0]
    : null;

  const image =
    typeof firstImage === "string"
      ? firstImage
      : firstImage?.url;

  const mediaImage = Array.isArray(property.media)
    ? property.media.find((item) => {
        const type = item?.type || item?.mediaType || "";
        return type !== "video" && item?.url;
      })?.url
    : null;

  const candidate =
    image ||
    mediaImage ||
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

export async function generateMetadata({ params }) {
  const { id } = await params;

  try {
    const response = await fetch(
      `${API_URL}/api/properties/${encodeURIComponent(id)}`,
      { cache: "no-store" }
    );

    if (!response.ok) {
      return {
        title: "Property Details",
        description:
          "Explore property listings for sale and rent across Nigeria on TalPlace.",
        robots: {
          index: false,
          follow: true,
        },
      };
    }

    const result = await response.json();
    const property = result.property || result.data || result;

    if (!property || !property.id) {
      return {
        title: "Property Details",
        description:
          "Explore property listings for sale and rent across Nigeria on TalPlace.",
        robots: {
          index: false,
          follow: true,
        },
      };
    }

    const propertyType =
      property.propertyType || property.type || "Property";

    const listingType = String(property.listingType || "")
      .replaceAll("_", " ")
      .toLowerCase();

    const location = [
      property.address,
      property.city,
      property.state,
      property.country,
    ]
      .filter(Boolean)
      .map((value) => String(value).replace(/,+\s*$/g, "").trim())
      .filter(Boolean)
      .filter((value, index, array) => array.indexOf(value) === index)
      .join(", ");

    const titleParts = [
      listingType
        ? `${propertyType} ${listingType}`
        : propertyType,
      location,
    ].filter(Boolean);

    const title = property.title || titleParts.join(" in ") || "Property Details";

    const originalDescription = String(property.description || "").trim();

    const listingLabel =
      listingType === "sale"
        ? "for sale"
        : listingType === "rent"
          ? "for rent"
          : listingType
            ? `for ${listingType}`
            : "";

    const propertyDetails = [
      Number(property.bedrooms) > 0
        ? `${property.bedrooms}-bedroom`
        : null,
      Number(property.bathrooms) > 0
        ? `${property.bathrooms}-bathroom`
        : null,
    ].filter(Boolean);

    const seoLocation = [
      property.city,
      property.state,
      property.country,
    ]
      .filter(Boolean)
      .map((value) => String(value).trim())
      .filter(Boolean)
      .filter((value, index, array) => array.indexOf(value) === index)
      .join(", ");

    const propertySummary = [
      propertyDetails.join(", "),
      propertyType.toLowerCase(),
    ]
      .filter(Boolean)
      .join(" ");

    const contextualDescription = [
      `${propertySummary}${listingLabel ? ` ${listingLabel}` : ""} in ${seoLocation || "Nigeria"}.`,
      originalDescription
        ? `${originalDescription.replace(/[.!?]+$/g, "")}.`
        : "",
      "View property details on TalPlace.",
    ]
      .filter(Boolean)
      .join(" ");

    const description = cleanDescription(
      contextualDescription,
      "Explore properties for sale and rent across Nigeria on TalPlace."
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
    console.error("PROPERTY SEO METADATA ERROR:", error);

    return {
      title: "Property Details",
      description:
        "Explore property listings for sale and rent across Nigeria on TalPlace.",
        robots: {
          index: false,
          follow: true,
        },
    };
  }
}

export default function PropertyLayout({ children }) {
  return children;
}








