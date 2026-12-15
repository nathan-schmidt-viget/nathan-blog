import Image, { type StaticImageData } from "next/image";

/** A full-screen image with the page's title, and the nav, over the top of it */
export function ImageHero({
  title,
  image,
}: {
  title: string;
  image: StaticImageData;
}): JSX.Element {
  return (
    <div className='image-hero relative isolate h-[80vh] min-h-120 overflow-hidden bg-slate text-white'>
      <Image
        src={image}
        alt=''
        fill
        priority
        sizes='80vw'
        className='-z-10 object-cover object-bottom'
      />
      {/* Keeps the text readable over any image */}
      <div className='absolute inset-x-0 top-0 -z-10 h-1/2 bg-gradient-to-b from-black/60 to-transparent' />
      <div className='max-w-5xl mx-auto px-6 pt-24 sm:pt-28'>
        <h1 className='title max-w-4xl text-4xl sm:text-6xl font-extrabold tracking-tighter text-balance'>
          {title}
        </h1>
      </div>
    </div>
  );
}
