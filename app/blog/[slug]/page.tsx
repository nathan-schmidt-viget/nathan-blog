import { notFound } from "next/navigation";
import { CustomMDX } from "app/components/mdx";
import { PageTitle } from "app/components/page-title";
import { formatDate, getBlogPosts } from "app/utils/utils";
import { baseUrl } from "app/sitemap";

type PageProps = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  let posts = getBlogPosts();

  return posts.map((post) => ({
    slug: post.slug,
  }));
}

export async function generateMetadata({ params }: PageProps) {
  const { slug } = await params;
  let post = getBlogPosts().find((post) => post.slug === slug);
  if (!post) {
    return;
  }

  let {
    title,
    publishedAt: publishedTime,
    summary: description,
    image,
  } = post.metadata;
  let ogImage = image
    ? image
    : `${baseUrl}/og?title=${encodeURIComponent(title)}`;

  return {
    title,
    description,
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: {
      title,
      description,
      type: "article",
      publishedTime,
      url: `${baseUrl}/blog/${post.slug}`,
      images: [
        {
          url: ogImage,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImage],
    },
  };
}

export default async function Blog({ params }: PageProps) {
  const { slug } = await params;
  let post = getBlogPosts().find((post) => post.slug === slug);

  if (!post) {
    notFound();
  }

  return (
    <section>
      <script
        type='application/ld+json'
        suppressHydrationWarning
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "BlogPosting",
            headline: post.metadata.title,
            datePublished: post.metadata.publishedAt,
            dateModified: post.metadata.publishedAt,
            description: post.metadata.summary,
            image: post.metadata.image
              ? `${baseUrl}${post.metadata.image}`
              : `${baseUrl}/og?title=${encodeURIComponent(post.metadata.title)}`,
            url: `${baseUrl}/blog/${post.slug}`,
            author: {
              "@type": "Person",
              "@id": `${baseUrl}/#person`,
              name: "Nathan Schmidt",
              url: baseUrl,
            },
          }).replace(/</g, "\\u003c"),
        }}
      />
      <PageTitle title={post.metadata.title}>
        <p className='mt-4 font-semibold'>
          {formatDate(post.metadata.publishedAt)}
        </p>
      </PageTitle>
      <div className='max-w-5xl mx-auto px-6 pt-10 pb-20 sm:pb-28'>
        <div className='flex flex-col items-start gap-4 max-w-3xl'>
          <p className='text-xl sm:text-2xl leading-relaxed text-pretty'>
            {post.metadata.summary}
          </p>
          <a
            href={post.metadata.url}
            target='_blank'
            className='inline-block mt-2 px-5 py-2.5 rounded-sm font-semibold bg-ink text-ground hover:bg-aspen hover:text-ink transition-colors duration-300 ease-glide focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink'
            rel='noopener noreferrer'
          >
            View Article
          </a>
        </div>
        {post.content && (
          <article className='prose max-w-3xl mt-12 border-t border-line pt-8 text-lg'>
            <CustomMDX source={post.content} />
          </article>
        )}
      </div>
    </section>
  );
}
