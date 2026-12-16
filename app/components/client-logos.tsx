import type { JSX } from "react";
import Image, { type StaticImageData } from "next/image";

import adCouncilLogo from "app/assets/images/logos/ad-council-logo.webp";
import ciscoLogo from "app/assets/images/logos/cisco-logo.webp";
import csuLogo from "app/assets/images/logos/csu-logo.svg";
import downtownFortCollinsLogo from "app/assets/images/logos/downtown-fort-collins-logo.svg";
import epicLogo from "app/assets/images/logos/epic-logo.webp";
import hachLogo from "app/assets/images/logos/hach-logo.svg";
import iaffLogo from "app/assets/images/logos/iaff-logo.webp";
import mwLogo from "app/assets/images/logos/mw-logo.svg";
import toddyLogo from "app/assets/images/logos/toddy-logo.svg";
import ucHealthLogo from "app/assets/images/logos/uchealth-logo.webp";
import waterpikLogo from "app/assets/images/logos/waterpik-logo.svg";
import ayloLogo from "app/assets/images/logos/Logosaylo.svg";
import catalistLogo from "app/assets/images/logos/Logoscatalist_2026-06-04-192919_ptow.svg";
import goodbidsLogo from "app/assets/images/logos/Logosgoodbids.svg";
import nestLogo from "app/assets/images/logos/Logosnest-realty.svg";
import whhaLogo from "app/assets/images/logos/whha-text.svg";

/** Dark gray, with white kept white */
const darkGray = "[filter:grayscale(1)_brightness(0.75)_contrast(2)]";

type Client = {
  name: string;
  logo: StaticImageData;
  width: string;
  filter?: string;
};

/** Widths are set per logo, so the wide and square ones look about the same size */
const clients: Client[] = [
	{ name: "Ad Council", logo: adCouncilLogo, width: "w-20" },
	  { name: "MW Components", logo: mwLogo, width: "w-48" },
  { name: "Colorado State University", logo: csuLogo, width: "w-32" },
  {
    name: "Downtown Fort Collins",
    logo: downtownFortCollinsLogo,
    width: "w-40",
	},
	  { name: "Cisco", logo: ciscoLogo, width: "w-28" },
  { name: "EPIC Insurance Brokers & Consultants", logo: epicLogo, width: "w-28" },
  { name: "Hach", logo: hachLogo, width: "w-28" },
  {
    name: "International Association of Fire Fighters",
    logo: iaffLogo,
    width: "w-24",
    // Lighter, or the F disappears into the red behind it
    filter: "[filter:grayscale(1)_brightness(1.5)]",
  },
  { name: "Toddy", logo: toddyLogo, width: "w-36" },
  { name: "UCHealth", logo: ucHealthLogo, width: "w-48" },
  { name: "Waterpik", logo: waterpikLogo, width: "w-36" },
];

/** Clients with their own project page, whose logos are already on the project cards */
const projectClients: Client[] = [
  { name: "GOODBIDS", logo: goodbidsLogo, width: "w-48" },
	{ name: "Aylo Health", logo: ayloLogo, width: "w-48" },
  { name: "Catalist", logo: catalistLogo, width: "w-48" },
  { name: "Nest Realty", logo: nestLogo, width: "w-48" },
  { name: "White House Historical Association", logo: whhaLogo, width: "w-48" },
];

export function ClientLogos({
  includeProjects = false,
}: {
  /** Also show the clients that have a project page */
  includeProjects?: boolean;
}): JSX.Element {
  const logos = includeProjects ? [...projectClients, ...clients] : clients;

  return (
    <section className='flex flex-col gap-12'>
      <h2 className='text-4xl sm:text-5xl font-extrabold tracking-tighter text-balance'>
        Clients I have worked with
      </h2>
      <ul
        className={`grid grid-cols-2 md:grid-cols-3 ${includeProjects ? "lg:grid-cols-4" : ""} items-center justify-items-center gap-x-6 gap-y-12`}
      >
        {logos.map(({ name, logo, width, filter = darkGray }) => (
          <li key={name}>
            <Image
              src={logo}
              alt={name}
              sizes='12rem'
              className={`${width} max-w-full h-auto ${filter} opacity-80`}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}
