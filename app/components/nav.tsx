"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const navItems = {
  "/": {
    name: "Home",
  },
  "/blog": {
    name: "Blog",
  },
  "/projects": {
    name: "Projects",
  },
  "/explorations": {
    name: "Explorations",
  },
};

export function Navbar(): JSX.Element {
  const pathname = usePathname();
  return (
    <header className='bg-sky-high'>
      <nav
        aria-label='Main'
        className='max-w-5xl mx-auto px-6 pt-6'
        id='nav'
      >
        <ul className='flex flex-wrap gap-x-5 sm:gap-x-8 gap-y-2'>
          {Object.entries(navItems).map(([path, { name }]) => {
            const isCurrent = pathname === path;
            const isActive =
              isCurrent || (path !== "/" && pathname.startsWith(`${path}/`));

            return (
              <li key={path}>
                <Link
                  href={path}
                  aria-current={isCurrent ? "page" : undefined}
                  className='flex items-center gap-2 py-1 font-semibold tracking-tight hover:underline focus-visible:underline decoration-2 underline-offset-4'
                >
                  {/* Trail blaze: the painted mark that says you're on route */}
                  {isActive && (
                    <span
                      aria-hidden='true'
                      className='w-1.5 h-4 rounded-[1px] bg-blaze'
                    />
                  )}
                  {name}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </header>
  );
}
