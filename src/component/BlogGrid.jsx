
import { getAllBlogPosts } from "@/lib/getAllBlogPosts";
import BlogCard from "./BlogCard";

export default async function BlogGrid() {
  let posts = [];

  try {
    posts = await getAllBlogPosts();
  } catch (error) {
    console.error("Failed to load blog posts:", error);
  }

  return (
    <section
      id="blog-articles"
      className="scroll-mt-20 bg-white px-4 py-16 transition-colors duration-300 dark:bg-gray-950 sm:px-6 md:py-24"
    >
      {/* SECTION HEADER */}
      <div className="mx-auto mb-12 max-w-5xl text-center md:mb-20">
        <p className="mb-5 text-xs uppercase tracking-[3px] text-[#A88416] dark:text-amber-400 sm:tracking-[4px] md:mb-6 md:text-sm">
          PROPERTY KNOWLEDGE &amp; INSIGHTS
        </p>

        <h2 className="mx-auto max-w-5xl font-serif text-3xl leading-tight text-[#111827] dark:text-gray-100 sm:text-4xl md:text-6xl lg:text-7xl">
          Your Guide to Smarter Property Decisions
        </h2>

        <p className="mx-auto mt-6 max-w-3xl text-sm leading-relaxed text-gray-600 dark:text-gray-300 sm:text-base md:mt-7 md:text-lg">
          Discover real estate market updates, property buying guides,
          investment strategies, and practical advice from TALPLACE to help
          you navigate your property journey with confidence.
        </p>

        <div className="mx-auto mt-8 h-1 w-16 bg-[#C9A227] dark:bg-amber-400" />
      </div>

      {/* BLOG POSTS */}
      {posts.length > 0 ? (
        <div className="mx-auto grid max-w-[1450px] grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 sm:gap-x-8 sm:gap-y-12 lg:grid-cols-3 lg:gap-y-14">
          {posts.map((post) => (
            <BlogCard
              key={String(post.slug || post._id || post.id || post.title)}
              post={post}
            />
          ))}
        </div>
      ) : (
        /* EMPTY STATE */
        <div className="mx-auto max-w-xl py-12 text-center sm:py-16">
          <h3 className="font-serif text-2xl text-[#111827] dark:text-gray-100">
            No articles available yet
          </h3>

          <p className="mt-3 text-sm leading-7 text-gray-600 dark:text-gray-400 sm:text-base">
            Please check back soon for the latest real estate insights.
          </p>
        </div>
      )}
    </section>
  );
}
