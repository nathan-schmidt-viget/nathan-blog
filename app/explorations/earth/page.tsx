import type { JSX } from "react";
import { PageTitle } from "../../components/page-title";
import { EarthGlobe } from "./earth-globe";

export const metadata = {
  title: "Earth",
  description:
    "A 3D Earth with the sun rising behind it, live wind and temperature, and locations you can plot.",
  alternates: { canonical: "/explorations/earth" },
};

export default function Page(): JSX.Element {
  return (
    <>
      <PageTitle title='Earth'>
        <p className='mt-4 max-w-2xl text-lg text-balance'>
          A three.js globe with the sun rising behind it. Wind and temperature
          come live from Open-Meteo, and you can plot your own locations.
        </p>
      </PageTitle>
      <div className='mt-10 pb-20 sm:pb-28'>
        <EarthGlobe />
      </div>
    </>
  );
}
