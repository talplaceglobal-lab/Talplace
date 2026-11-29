
import Image from "next/image";
import Link from "next/link";
import Comments from "@/component/Comments";
import { notFound } from "next/navigation";
import {
  Calendar,
  Search,
  ArrowUpRight,
  Clock3,
  Tag,
} from "lucide-react";
import {
  FaFacebookF,
  FaInstagram,
  FaXTwitter,
} from "react-icons/fa6";
import { getAllBlogPosts } from "@/lib/getAllBlogPosts";

const FALLBACK_IMAGE = "/house.png";

function cleanMetaDescription(value) {
  return String(value || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 160);
}

async function findPostBySlug(slug) {
  const allPosts = await getAllBlogPosts();

  return allPosts.find(
    (item) =>
      String(item.slug || item._id || item.id) === String(slug)
  ) || null;
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const post = await findPostBySlug(slug);

  if (!post) {
    return {
      title: "Article Not Found",
      robots: {
        index: false,
        follow: false,
      },
    };
  }

  const title = post.title || "Real Estate Article";
  const description = cleanMetaDescription(
    post.excerpt ||
    post.introduction?.[0] ||
    post.description ||
    post.content
  );

  const image = post.image || post.featuredImage || "";

  const absoluteImage =
    typeof image === "string" &&
    /^https?:\/\//i.test(image)
      ? image
      : undefined;

  return {
    title,
    description,
    openGraph: {
      type: "article",
      title,
      description,
      ...(absoluteImage
        ? { images: [{ url: absoluteImage, alt: title }] }
        : {}),
    },
    twitter: {
      card: absoluteImage ? "summary_large_image" : "summary",
      title,
      description,
      ...(absoluteImage ? { images: [absoluteImage] } : {}),
    },
  };
}

function getPostUrl(post) {
  return `/blog/${post.slug || post._id?.toString() || post.id}`;
}

function getPostImage(post) {
  return post.image || post.featuredImage || FALLBACK_IMAGE;
}

function formatDate(date) {
  if (!date) return "Recently published";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return String(date);
  }

  return parsedDate.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function splitContent(value) {
  if (Array.isArray(value)) {
    return value.filter(Boolean);
  }

  if (typeof value !== "string" || !value.trim()) {
    return [];
  }

  return value
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
}

export default async function BlogPost({ params }) {
  const { slug } = await params;
  const allPosts = await getAllBlogPosts();

  const post = allPosts.find(
    (item) =>
      String(item.slug || item._id || item.id) === String(slug)
  );

  if (!post) {
    notFound();
  }

  const postSlug = String(post.slug || post._id || post.id);
  const postImage = getPostImage(post);

  const recentPosts = allPosts
    .filter(
      (item) =>
        String(item.slug || item._id || item.id) !== postSlug
    )
    .slice(0, 4);

  const articleTags =
    Array.isArray(post.tags) && post.tags.length > 0
      ? post.tags
      : [post.category || "Real Estate"];

  const articleImages = [
    ...new Set(
      [
        ...(Array.isArray(post.images) ? post.images : []),
        ...(Array.isArray(post.contentImages)
          ? post.contentImages
          : []),
      ].filter(
        (image) =>
          typeof image === "string" &&
          image.trim() &&
          image !== postImage
      )
    ),
  ];

  const introduction = splitContent(post.introduction);
  const sections = Array.isArray(post.sections)
    ? post.sections
    : [];

  // Support posts returned by the Express API as well as the
  // older structured blog-post format.
  const plainContent = splitContent(post.content);

  const displaySections =
    sections.length > 0
      ? sections
      : plainContent.length > 0
        ? [
            {
              heading: "Read the Article",
              content: plainContent,
              image: "",
            },
          ]
        : [];

  const shareUrl = `https://talplace.com${getPostUrl(post)}`;

  return (
    <main className="overflow-hidden bg-[#f9f8f4] text-[#111827] transition-colors duration-300 dark:bg-gray-950 dark:text-gray-100">
      {/* HERO */}
      <section className="relative h-[65vh] min-h-[480px] overflow-hidden md:h-[78vh]">
        <Image
          src={postImage}
          alt={post.title || "TALPLACE real estate article"}
          fill
          priority
          sizes="100vw"
          className="object-cover"
        />

        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/35 to-black/10" />

        <div className="absolute inset-0 flex items-center justify-center px-5 md:px-8">
          <div className="max-w-5xl text-center text-white">
            <p className="mb-6 text-xs uppercase tracking-[4px] text-[#E7C75A] md:text-sm">
              TALPLACE Property Journal
            </p>

            <h1 className="mb-8 font-serif text-4xl leading-tight sm:text-5xl md:text-7xl">
              {post.title}
            </h1>

            <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-3 text-sm text-white/90">
              <span className="flex items-center gap-2">
                <Calendar size={16} />
                {formatDate(post.date || post.createdAt)}
              </span>

              {post.category && (
                <span className="flex items-center gap-2">
                  <Tag size={16} />
                  {post.category}
                </span>
              )}

              {post.readTime && (
                <span className="flex items-center gap-2">
                  <Clock3 size={16} />
                  {post.readTime}
                </span>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ARTICLE CONTENT */}
      <section className="py-12 md:py-20 lg:py-24">
        <div className="mx-auto max-w-[1450px] px-4 sm:px-6 md:px-8">
          <div className="grid min-w-0 gap-10 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-12 xl:grid-cols-[minmax(0,1fr)_370px] xl:gap-16">
            {/* MAIN ARTICLE */}
            <article className="min-w-0">
              {/* AUTHOR */}
              <div className="mb-10 flex flex-wrap items-center justify-between gap-5 border-b border-gray-200 pb-6 dark:border-gray-800">
                <div>
                  <p className="mb-2 text-xs uppercase tracking-[3px] text-[#A88416] dark:text-[#D6B347]">
                    Written by
                  </p>

                  <p className="font-semibold text-[#111827] dark:text-gray-100">
                    {post.author || "TALPLACE Team"}
                  </p>
                </div>

                <Link
                  href="/verified-properties"
                  className="inline-flex items-center gap-2 text-sm font-semibold text-[#A88416] transition hover:text-[#111827] dark:text-[#D6B347] dark:hover:text-white"
                >
                  Explore Properties
                  <ArrowUpRight size={17} />
                </Link>
              </div>

              {/* INTRODUCTION */}
              {(introduction.length > 0 || post.description) && (
                <div className="mb-12 md:mb-14">
                  {(introduction.length > 0
                    ? introduction
                    : splitContent(post.description)
                  ).map((paragraph, index) => (
                    <p
                      key={`${index}-${paragraph.slice(0, 20)}`}
                      className={`mb-6 text-lg leading-[1.9] text-gray-700 dark:text-gray-300 md:text-xl ${
                        index === 0
                          ? "first-letter:float-left first-letter:mr-3 first-letter:font-serif first-letter:text-6xl first-letter:font-semibold first-letter:leading-[1] first-letter:text-[#A88416] dark:first-letter:text-[#D6B347]"
                          : ""
                      }`}
                    >
                      {paragraph}
                    </p>
                  ))}
                </div>
              )}

              {/* ARTICLE IMAGE GALLERY */}
              {articleImages.length > 0 && (
                <div className="mb-12 space-y-5 md:mb-16">
                  {articleImages.map((image, index) => (
                    <div
                      key={`${image}-${index}`}
                      className={`relative overflow-hidden bg-gray-100 dark:bg-gray-900 ${
                        index === 0
                          ? "h-[260px] sm:h-[380px] md:h-[520px]"
                          : "h-[220px] sm:h-[320px]"
                      }`}
                    >
                      <Image
                        src={image}
                        alt={`${post.title} - property image ${index + 1}`}
                        fill
                        sizes="(max-width: 768px) 100vw, 900px"
                        className="object-cover"
                      />
                    </div>
                  ))}
                </div>
              )}

              {/* ARTICLE SECTIONS */}
              <div className="space-y-12 md:space-y-16">
                {displaySections.map((section, index) => {
                  const paragraphs = splitContent(section.content);

                  return (
                    <section key={`${section.heading || "section"}-${index}`}>
                      {section.heading && (
                        <h2 className="mb-6 font-serif text-2xl leading-tight text-[#111827] dark:text-gray-100 sm:text-3xl md:text-4xl">
                          {section.heading}
                        </h2>
                      )}

                      {section.image && (
                        <div className="relative mb-8 h-[240px] overflow-hidden bg-gray-100 dark:bg-gray-900 sm:h-[350px]">
                          <Image
                            src={section.image}
                            alt={section.heading || post.title}
                            fill
                            sizes="(max-width: 768px) 100vw, 900px"
                            className="object-cover"
                          />
                        </div>
                      )}

                      <div>
                        {paragraphs.map((paragraph, paragraphIndex) => (
                          <p
                            key={paragraphIndex}
                            className="mb-6 text-base leading-[1.95] text-gray-700 dark:text-gray-300 md:text-lg"
                          >
                            {paragraph}
                          </p>
                        ))}
                      </div>
                    </section>
                  );
                })}
              </div>

              {/* ARTICLE QUOTE */}
              {post.quote && (
                <blockquote className="my-12 border-l-4 border-[#C9A227] bg-white px-6 py-8 dark:border-l-[#D6B347] dark:bg-gray-900 md:my-20 md:px-10 md:py-10">
                  <p className="font-serif text-xl italic leading-relaxed text-[#111827] dark:text-gray-100 md:text-3xl">
                    â€œ{post.quote}â€
                  </p>
                </blockquote>
              )}

              {/* TAGS AND SHARING */}
              <div className="my-12 flex flex-col gap-7 border-y border-gray-200 py-8 dark:border-gray-800 md:my-14">
                <div>
                  <p className="mb-4 text-xs uppercase tracking-[3px] text-[#A88416] dark:text-[#D6B347]">
                    Article Topics
                  </p>

                  <div className="flex flex-wrap gap-3">
                    {articleTags.map((tag, index) => (
                      <span
                        key={`${tag}-${index}`}
                        className="border border-gray-200 bg-white px-4 py-2 text-sm text-gray-700 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4">
                  <p className="text-sm font-semibold text-[#111827] dark:text-gray-100">
                    Share this article
                  </p>

                  <div className="flex items-center gap-5">
                    <a
                      href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Share on Facebook"
                      className="text-gray-600 transition hover:text-[#A88416] dark:text-gray-400 dark:hover:text-[#D6B347]"
                    >
                      <FaFacebookF size={19} />
                    </a>

                    <a
                      href={`https://twitter.com/intent/tweet?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(post.title || "")}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Share on X"
                      className="text-gray-600 transition hover:text-[#A88416] dark:text-gray-400 dark:hover:text-[#D6B347]"
                    >
                      <FaXTwitter size={19} />
                    </a>

                    <a
                      href="https://www.instagram.com/"
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Open Instagram"
                      className="text-gray-600 transition hover:text-[#A88416] dark:text-gray-400 dark:hover:text-[#D6B347]"
                    >
                      <FaInstagram size={19} />
                    </a>
                  </div>
                </div>
              </div>

              {/* PROPERTY CTA */}
              <div className="mb-12 bg-[#111827] p-6 text-white dark:bg-gray-900 dark:ring-1 dark:ring-gray-800 sm:p-8 md:mb-16 md:p-12">
                <p className="mb-4 text-xs uppercase tracking-[3px] text-[#E7C75A]">
                  Your Property Journey Starts Here
                </p>

                <h2 className="mb-5 font-serif text-2xl leading-tight sm:text-3xl md:text-4xl">
                  Looking for your next property?
                </h2>

                <p className="mb-8 max-w-2xl text-sm leading-7 text-gray-300 sm:text-base">
                  Explore property opportunities with TALPLACE and take the
                  next step towards finding a home or investment that suits
                  your needs.
                </p>

                <Link
                  href="/verified-properties"
                  className="inline-flex items-center gap-3 bg-[#C9A227] px-5 py-4 text-sm font-semibold text-[#111827] transition hover:bg-[#A88416] sm:px-6 sm:text-base"
                >
                  Browse Properties
                  <ArrowUpRight size={18} />
                </Link>
              </div>

              {/* COMMENTS */}
              <div>
                <Comments slug={postSlug} />
              </div>
            </article>

            {/* SIDEBAR */}
            <aside className="h-fit space-y-8 lg:sticky lg:top-10">
              {/* SEARCH */}
              <div className="border border-gray-100 bg-white p-6 dark:border-gray-800 dark:bg-gray-900 md:p-8">
                <h3 className="mb-6 font-serif text-2xl text-[#111827] dark:text-gray-100">
                  Explore Articles
                </h3>

                <form action="/blog" method="get" className="relative">
                  <input
                    type="search"
                    name="search"
                    placeholder="Search real estate..."
                    aria-label="Search real estate articles"
                    className="w-full border border-gray-200 bg-[#f9f8f4] p-4 pr-12 text-sm text-gray-900 outline-none placeholder:text-gray-400 focus:border-[#C9A227] dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100 dark:placeholder:text-gray-500"
                  />

                  <button
                    type="submit"
                    aria-label="Search articles"
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 transition hover:text-[#A88416] dark:text-gray-400 dark:hover:text-[#D6B347]"
                  >
                    <Search size={19} />
                  </button>
                </form>
              </div>

              {/* RECENT POSTS */}
              <div className="border border-gray-100 bg-white p-6 dark:border-gray-800 dark:bg-gray-900 md:p-8">
                <p className="mb-3 text-xs uppercase tracking-[3px] text-[#A88416] dark:text-[#D6B347]">
                  Keep Reading
                </p>

                <h3 className="mb-8 font-serif text-2xl text-[#111827] dark:text-gray-100">
                  Recent Articles
                </h3>

                {recentPosts.length > 0 ? (
                  <div className="space-y-7">
                    {recentPosts.map((item) => (
                      <Link
                        key={String(item.slug || item._id || item.id)}
                        href={getPostUrl(item)}
                        className="group flex gap-4"
                      >
                        <div className="relative h-20 w-20 shrink-0 overflow-hidden bg-gray-100 sm:h-24 sm:w-24 dark:bg-gray-800">
                          <Image
                            src={getPostImage(item)}
                            alt={item.title || "Real estate article"}
                            fill
                            sizes="96px"
                            className="object-cover transition-transform duration-500 group-hover:scale-110"
                          />
                        </div>

                        <div className="min-w-0">
                          <p className="mb-2 text-xs text-gray-500 dark:text-gray-400">
                            {formatDate(item.date || item.createdAt)}
                          </p>

                          <h4 className="line-clamp-3 font-serif text-base leading-snug text-[#111827] transition-colors group-hover:text-[#A88416] dark:text-gray-100 dark:group-hover:text-[#D6B347] sm:text-lg">
                            {item.title}
                          </h4>

                          <span className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#A88416] dark:text-[#D6B347]">
                            Read Article
                            <ArrowUpRight size={13} />
                          </span>
                        </div>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    More articles are coming soon.
                  </p>
                )}

                <Link
                  href="/blog"
                  className="mt-8 flex items-center justify-between gap-3 border-t border-gray-200 pt-5 text-sm font-semibold text-gray-800 transition hover:text-[#A88416] dark:border-gray-800 dark:text-gray-200 dark:hover:text-[#D6B347]"
                >
                  View All Articles
                  <ArrowUpRight size={17} />
                </Link>
              </div>

              {/* SIDEBAR CTA */}
              <div className="bg-[#f0ead9] p-7 dark:bg-gray-900 dark:ring-1 dark:ring-gray-800 md:p-8">
                <p className="mb-4 text-xs uppercase tracking-[3px] text-[#8B6D13] dark:text-[#D6B347]">
                  TALPLACE
                </p>

                <h3 className="mb-4 font-serif text-2xl leading-snug text-[#111827] dark:text-gray-100">
                  Find a property that feels right.
                </h3>

                <p className="mb-6 text-sm leading-7 text-gray-700 dark:text-gray-300">
                  Explore property listings and discover options for your
                  next move.
                </p>

                <Link
                  href="/verified-properties"
                  className="inline-flex items-center gap-2 text-sm font-semibold text-[#111827] transition hover:text-[#8B6D13] dark:text-gray-100 dark:hover:text-[#D6B347]"
                >
                  Explore Properties
                  <ArrowUpRight size={17} />
                </Link>
              </div>
            </aside>
          </div>
        </div>
      </section>
    </main>
  );
}

