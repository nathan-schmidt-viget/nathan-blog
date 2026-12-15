import { BlogPosts } from "app/components/posts";
import About from "app/components/about";
import { Landscape } from "app/components/landscape";

export default function Page(): JSX.Element {
  return (
    <>
      <div className='bg-gradient-to-b from-sky-high to-sky text-title overflow-hidden'>
        <div className='relative z-10 max-w-5xl mx-auto px-6 pt-12 sm:pt-16 pb-8 sm:pb-4'>
          <h1 className='text-[clamp(3.25rem,11vw,8rem)] leading-[0.9] font-black tracking-tighter'>
            Nathan Schmidt
          </h1>
          <p className='mt-4 text-xl sm:text-2xl font-medium'>
            Senior Web Developer
          </p>
        </div>
        <Landscape view='summit' />
      </div>
      <div className='max-w-5xl mx-auto px-6'>
        <section className='max-w-3xl pt-8 pb-16 sm:pt-12 sm:pb-24 text-lg sm:text-xl leading-relaxed'>
          <About />
        </section>
        <section className='pb-20 sm:pb-28'>
          <h2 className='mb-8 text-4xl sm:text-5xl font-extrabold tracking-tighter'>
            Blog
          </h2>
          <BlogPosts headingLevel='h3' />
        </section>
      </div>
    </>
  );
}
