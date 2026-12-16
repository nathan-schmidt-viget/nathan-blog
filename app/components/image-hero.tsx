import type { JSX } from "react";
import Image, { type StaticImageData } from "next/image";

/** A full-screen image with the page's title, and the nav, over the top of it */
export function ImageHero({
  title,
  image,
}: {
  title: string;
  image: StaticImageData;
}): JSX.Element {
  // The image covers the hero, so on tall screens it's drawn wider than the
  // viewport. These match the hero's 80vh height and 30rem minimum.
  const ratio = image.width / image.height;
  const sizes = `max(100vw, ${Math.ceil(80 * ratio)}vh, ${Math.ceil(30 * ratio)}rem)`;

  return (
    <div className='image-hero relative isolate h-[80vh] min-h-[30rem] overflow-hidden bg-slate text-white'>
      <Image
        src={image}
        alt=''
        fill
        priority
        sizes={sizes}
        className='-z-10 object-cover object-bottom'
      />
      {/* Keeps the nav and title readable over any image: the shade holds behind them, then fades out over the bottom padding */}
      <div className='pb-32 bg-[linear-gradient(rgb(0_0_0/0.6)_calc(100%-8rem),transparent)]'>
        <div className='max-w-5xl mx-auto px-6 pt-24 sm:pt-28'>
          <h1 className='title max-w-4xl text-4xl sm:text-6xl font-extrabold tracking-tighter text-balance'>
            {title}
          </h1>
        </div>
      </div>
    </div>
  );
}
