export const HERO_SLIDES_KEY = "talplace-hero-slides";

export const defaultHeroSlides = [
  {
    id: "slide-1",
    title: "Find Your Dream Home",
    description: "Discover properties that match your lifestyle.",
    images: ["/images/hero-home.jpg"],
    badgeText: "Your next chapter starts here",
    buttonText: "Explore Properties",
    buttonLink: "/properties",
    secondaryButtonText: "Meet Our Agents",
    secondaryButtonLink: "/agents",
    status: "Active",
  },
  {
    id: "slide-2",
    title: "Your Next Property Starts Here",
    description:
      "Browse homes, land, and investment opportunities across Nigeria.",
    images: ["/images/hero-property.jpg"],
    badgeText: "Find your next opportunity",
    buttonText: "Get Started",
    buttonLink: "/properties",
    secondaryButtonText: "Meet Our Agents",
    secondaryButtonLink: "/agents",
    status: "Inactive",
  },
];

export function normalizeHeroSlide(slide) {
  return {
    ...slide,
    images:
      Array.isArray(slide.images) && slide.images.length > 0
        ? slide.images
        : slide.imageUrl
          ? [slide.imageUrl]
          : [],
  };
}

export function getHeroSlides() {
  if (typeof window === "undefined") {
    return defaultHeroSlides.map(normalizeHeroSlide);
  }

  try {
    const saved = window.localStorage.getItem(HERO_SLIDES_KEY);

    if (!saved) {
      return defaultHeroSlides.map(normalizeHeroSlide);
    }

    const parsed = JSON.parse(saved);

    return Array.isArray(parsed)
      ? parsed.map(normalizeHeroSlide)
      : defaultHeroSlides.map(normalizeHeroSlide);
  } catch (error) {
    console.error("Unable to load hero slides:", error);
    return defaultHeroSlides.map(normalizeHeroSlide);
  }
}

export function saveHeroSlides(slides) {
  if (typeof window === "undefined") return;

  window.localStorage.setItem(
    HERO_SLIDES_KEY,
    JSON.stringify(slides.map(normalizeHeroSlide))
  );

  window.dispatchEvent(new Event("talplace-hero-slides-updated"));
}