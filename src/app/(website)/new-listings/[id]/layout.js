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

  return text.length > maxLength
    ? `${text.slice(0, maxLength - 3).trim()}...`
    : text;
}

function getPropertyImage(property) {
  const firstImage = Array.isArray(property.images)
    ? property.images[0]
    : null;

  const mediaImage = Array.isArray(property.media)
    ? property.media.find((item) => {
        const type = item?.type || item?.mediaType || "";
        return type !== "video" && item?.url;
      })?.url
    : null;

  const candidate =
    (typeof firstImage === "string" ? firstImage : firstImage?.url) ||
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

function createUnavailableMetadata(isAgentRepost) {
  return {
    title: isAgentRepost ? "Agent Repost" : "New Property Listing",
    description:
      "Explore property listings for sale and rent across Nigeria on TalPlace.",
    robots: {
      index: false,
      follow: true,
    },
  };
}

export async function generateMetadata({ params, searchParams }) {
  const { id } = await params;
  const query = await searchParams;
  const isAgentRepost = query?.source === "AGENT_REPOST";

  if (!isAgentRepost) {
    return {
      title: "Property Listing",
      description:
        "View property details and explore properties for sale and rent across Nigeria on TalPlace.",
      robots: {
        index: false,
        follow: true,
      },
    };
  }

  try {
    const response = await fetch(
      `${API_URL}/api/agent-reposts/public/${encodeURIComponent(id)}`,
      { cache: "no-store" }
    );

    if (!response.ok) {
      return createUnavailableMetadata(true);
    }

    const data = await response.json();
    const property =
      data?.repost ?? data?.data?.repost ?? data?.data;

    if (!property || property.id === undefined) {
      return createUnavailableMetadata(true);
    }

    const propertyType = cleanText(
      property.type || property.propertyType || "Property"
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

    const bedrooms = Number(property.bedrooms ?? property.beds);
    const bathrooms = Number(property.bathrooms ?? property.baths);

    const details = [
      bedrooms > 0 ? `${bedrooms}-bedroom` : "",
      bathrooms > 0 ? `${bathrooms}-bathroom` : "",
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
        "Explore this agent property repost on TalPlace.",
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
    console.error("NEW LISTING SEO METADATA ERROR:", error);
    return createUnavailableMetadata(true);
  }
}

export default function NewListingDetailLayout({ children }) {
  return children;
}
