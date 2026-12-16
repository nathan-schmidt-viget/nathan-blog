import type { JSX } from "react";
import Image from "next/image";
import portrait from "app/assets/images/nathan-schmidt.jpg";
import { getAbout } from "../utils/utils";
import { DynamicMDX } from "../utils/dynamic-mdx";

export default function About(): JSX.Element {
  const about = getAbout().find((post) => post.slug === "about");
  return (
    <section className='flex flex-col md:flex-row items-start gap-6'>
      <div className='relative aspect-square overflow-hidden rounded-full shrink-0 w-40'>
        {/* The photo is 4:3 and cropped to a square, so it's drawn a third wider than the circle */}
        <Image
          src={portrait}
          alt='Nathan Schmidt'
          placeholder='blur'
          fill
          sizes='13.375rem'
          className='object-cover'
        />
      </div>
      <div className='prose text-pretty'>
        {about && <DynamicMDX source={about.content} />}
      </div>
    </section>
  );
}
