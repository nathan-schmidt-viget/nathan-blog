import type { JSX } from "react";
import type { Metadata } from "next";
import { ClientLogos } from "app/components/client-logos";
import About from "app/components/about";
import { Landscape } from "app/components/landscape";
import { links } from "app/components/footer";
import portrait from "app/assets/images/nathan-schmidt.jpg";
import { baseUrl } from "app/sitemap";

export const metadata: Metadata = {
  title: { absolute: "Nathan Schmidt – Senior Web Developer in Colorado" },
  alternates: { canonical: "/" },
};

const person = {
  "@context": "https://schema.org",
  "@type": "Person",
  "@id": `${baseUrl}/#person`,
  name: "Nathan Schmidt",
  jobTitle: "Senior UI Web Developer",
  url: baseUrl,
  image: `${baseUrl}${portrait.src}`,
  worksFor: {
    "@type": "Organization",
    name: "Viget",
    url: "https://www.viget.com",
  },
  homeLocation: {
    "@type": "State",
    name: "Colorado",
  },
  knowsAbout: [
    "Web development",
    "Web accessibility",
    "WordPress",
    "PHP",
    "React",
    "JavaScript",
    "TypeScript",
    "Tailwind CSS",
    "Next.js",
    "Claude",
  ],
  sameAs: links.map(({ href }) => href),
};

export default function Page(): JSX.Element {
  return (
    <>
      <script
        type='application/ld+json'
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(person).replace(/</g, "\\u003c"),
        }}
      />
      <div className='sky sky-summit text-title overflow-hidden'>
        <div className='relative z-10 max-w-5xl mx-auto px-6 pt-12 sm:pt-16 pb-8 sm:pb-4'>
          <h1 className='text-[clamp(2.5rem,8vw,6rem)] leading-[0.9] font-bold tracking-tighter'>
            Nathan Schmidt
          </h1>
          <p className='mt-4 text-xl sm:text-2xl font-medium'>
            Senior UI Web Developer
          </p>
        </div>
        <Landscape summit />
      </div>
      <div className='max-w-5xl mx-auto px-6'>
        <section className='max-w-3xl pt-8 pb-16 sm:pt-12 sm:pb-24 text-lg sm:text-xl leading-relaxed'>
          <About />
        </section>
        <div className='pb-20 sm:pb-28'>
          <ClientLogos includeProjects />
        </div>
      </div>
    </>
  );
}
