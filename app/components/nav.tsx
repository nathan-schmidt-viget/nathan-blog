"use client";

import type { JSX } from "react";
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
    <header className='sky-top text-title'>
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
                  className='flex items-center gap-2 py-1 font-semibold tracking-tight'
                >
                  {/* Trail blaze: the painted mark that says you're on route */}
                  {isActive && (
                    <span
                      aria-hidden='true'
                      className='w-1.5 h-4 rounded-[1px] bg-aspen'
                    />
                  )}
                  <span className='draw-underline'>{name}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </header>
  );
}
