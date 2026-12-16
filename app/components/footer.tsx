import type { JSX } from "react";
import CurrentYear from "./current-year";

function ArrowIcon(): JSX.Element {
  return (
    <svg
      aria-hidden='true'
      width='12'
      height='12'
      viewBox='0 0 12 12'
      fill='none'
      xmlns='http://www.w3.org/2000/svg'
    >
      <path
        d='M2.07102 11.3494L0.963068 10.2415L9.2017 1.98864H2.83807L2.85227 0.454545H11.8438V9.46023H10.2955L10.3097 3.09659L2.07102 11.3494Z'
        fill='currentColor'
      />
    </svg>
  );
}

export const links = [
  { name: "GitHub", href: "https://github.com/nathan-schmidt-viget" },
  {
    name: "LinkedIn",
    href: "https://www.linkedin.com/in/nathanschmidtdeveloper/",
  },
];

export default function Footer(): JSX.Element {
  return (
    <footer className='bg-slate text-ground'>
      <div className='max-w-5xl mx-auto px-6 py-12 flex flex-col gap-8 sm:flex-row sm:items-center sm:justify-between'>
        <ul className='flex flex-wrap gap-x-8 gap-y-3 text-lg font-semibold'>
          {links.map(({ name, href }) => (
            <li key={name}>
              <a
                className='group flex items-center gap-2'
                rel='noopener noreferrer'
                target='_blank'
                href={href}
              >
                <span className='draw-underline'>{name}</span>
                <span className='transition duration-300 ease-glide motion-safe:group-hover:translate-x-0.5 motion-safe:group-hover:-translate-y-0.5'>
                  <ArrowIcon />
                </span>
              </a>
            </li>
          ))}
        </ul>
        <p className='text-sm'>
          © <CurrentYear buildYear={new Date().getFullYear()} /> Nathan Schmidt
        </p>
      </div>
    </footer>
  );
}
