import { notFound } from "next/navigation";
import { CustomMDX } from "app/components/mdx";
import { PageHeader } from "app/components/page-header";
import { ImageHero } from "app/components/image-hero";
import { getProjects } from "../../utils/utils";
import { baseUrl } from "app/sitemap";
import Image from "next/image";
import Link from "next/link";
import { getHero, projectLogos } from "../images";

type PageProps = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  let posts = getProjects();

  return posts.map((post) => ({
    slug: post.slug,
  }));
}

export async function generateMetadata({ params }: PageProps) {
  const { slug } = await params;
  let post = getProjects().find((post) => post.slug === slug);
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
    alternates: { canonical: `/projects/${post.slug}` },
    openGraph: {
      title,
      description,
      type: "website",
      publishedTime,
      url: `${baseUrl}/projects/${post.slug}`,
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

export default async function Projects({ params }: PageProps) {
  const { slug } = await params;
  let post = getProjects().find((post) => post.slug === slug);

  if (!post) {
    notFound();
  }

  const logo = projectLogos[post.slug];
  const hero = post.metadata.hero && (await getHero(post.metadata.hero));

  return (
    <section>
      <script
        type='application/ld+json'
        suppressHydrationWarning
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "CreativeWork",
            headline: post.metadata.title,
            datePublished: post.metadata.publishedAt,
            dateModified: post.metadata.publishedAt,
            description: post.metadata.summary,
            keywords: post.metadata.tech,
            image: post.metadata.image
              ? `${baseUrl}${post.metadata.image}`
              : `${baseUrl}/og?title=${encodeURIComponent(post.metadata.title)}`,
            url: `${baseUrl}/projects/${post.slug}`,
            author: {
              "@type": "Person",
              "@id": `${baseUrl}/#person`,
              name: "Nathan Schmidt",
              url: baseUrl,
            },
          }).replace(/</g, "\\u003c"),
        }}
      />
      {hero ? (
        <ImageHero title={post.metadata.title} image={hero} />
      ) : (
        <PageHeader title={post.metadata.title} />
      )}
      <div className='max-w-5xl mx-auto px-6 pt-10 pb-20 sm:pb-28'>
        <div className='grid gap-10 md:grid-cols-[1fr_18rem] md:gap-16 items-start'>
          <div className='flex flex-col items-start gap-4'>
            <p className='text-xl sm:text-2xl leading-relaxed text-pretty'>
              {post.metadata.summary}
            </p>
            <Link
              href={post.metadata.url}
              target='_blank'
              className='inline-block mt-2 px-5 py-2.5 rounded-sm font-semibold bg-ink text-ground hover:bg-aspen hover:text-ink transition-colors duration-300 ease-glide focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink'
              rel='noopener noreferrer'
            >
              View Project
            </Link>
          </div>
          <div className='flex flex-col items-start gap-3 border-t-4 border-aspen pt-4'>
            {logo && (
              <div className='flex justify-center w-full bg-panel border border-line rounded-sm mb-2'>
                <Image src={logo} alt='' className='w-[13.75rem] h-auto' />
              </div>
            )}
            <p className='text-lg font-bold'>{post.metadata.role}</p>
            {post.metadata.award && (
              <p className='text-xs font-bold bg-aspen text-ink px-2 py-1 rounded-sm'>
                {post.metadata.award}
              </p>
            )}
            <p className='text-muted'>{post.metadata.tech}</p>
          </div>
        </div>
        {post.content && (
          <div className='prose max-w-3xl mt-12 border-t border-line pt-8 text-lg'>
            <CustomMDX source={post.content} />
          </div>
        )}
      </div>
    </section>
  );
}
