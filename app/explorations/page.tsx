import type { JSX } from "react";
import { Explorations } from "../components/explorations";
import { PageTitle } from "../components/page-title";

export const metadata = {
  title: "Explorations",
  description: "Experiments, demos, and things I'm playing with.",
  alternates: { canonical: "/explorations" },
};

export default function Page(): JSX.Element {
  return (
    <>
      <PageTitle title='Explorations' />
      <div className='max-w-5xl mx-auto px-6 pt-10 pb-20 sm:pb-28'>
        <Explorations />
      </div>
    </>
  );
}
