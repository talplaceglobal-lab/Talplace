
const API_URL =
  process.env.API_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:5000";

export async function getAllBlogPosts() {
  try {
    const response = await fetch(`${API_URL}/api/blog`, {
      cache: "no-store",
    });

    if (!response.ok) {
      throw new Error(`Blog API returned ${response.status}`);
    }

    const data = await response.json();

    if (!data.success || !Array.isArray(data.posts)) {
      throw new Error(data.message || "Invalid blog API response.");
    }

    return data.posts;
  } catch (error) {
    console.error("Unable to fetch blog posts:", error);
    throw error;
  }
}

export async function getBlogPostBySlug(slug) {
  try {
    const response = await fetch(
      `${API_URL}/api/blog/${encodeURIComponent(slug)}`,
      { cache: "no-store" }
    );

    if (response.status === 404) return null;

    if (!response.ok) {
      throw new Error(`Blog API returned ${response.status}`);
    }

    const data = await response.json();

    return data.success ? data.post : null;
  } catch (error) {
    console.error("Unable to fetch blog post:", error);
    throw error;
  }
}
