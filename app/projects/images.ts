import type { StaticImageData } from "next/image";

import ayloLogo from "app/assets/images/Logosaylo.svg";
import catalistLogo from "app/assets/images/Logoscatalist_2026-06-04-192919_ptow.svg";
import goodbidsLogo from "app/assets/images/Logosgoodbids.svg";
import nestLogo from "app/assets/images/Logosnest-realty.svg";
import whhaLogo from "app/assets/images/whha-text.svg";

/** Each project's logo, by slug (its file name in ./work) */
export const projectLogos: Record<string, StaticImageData | undefined> = {
  aylohealth: ayloLogo,
  catalist: catalistLogo,
  goodbids: goodbidsLogo,
  "nest-realty-platform": nestLogo,
  whitehousehistory: whhaLogo,
};

/** Loads the image named by `hero` in a project's frontmatter */
export async function getHero(file: string): Promise<StaticImageData> {
  return (await import(`../assets/images/heroes/${file}`)).default;
}
