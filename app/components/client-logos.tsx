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

/** Dark gray, with white kept white */
const darkGray = "[filter:grayscale(1)_brightness(0.75)_contrast(2)]";

/** Widths are set per logo, so the wide and square ones look about the same size */
const clients: {
  name: string;
  logo: StaticImageData;
  width: string;
  filter?: string;
}[] = [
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

export function ClientLogos(): JSX.Element {
  return (
    <section className='flex flex-col gap-12'>
      <h2 className='text-4xl sm:text-5xl font-extrabold tracking-tighter text-balance'>
        Clients I have worked with
      </h2>
      <ul className='grid grid-cols-2 md:grid-cols-3 items-center justify-items-center gap-x-6 gap-y-12'>
        {clients.map(({ name, logo, width, filter = darkGray }) => (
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
