import type { JSX } from "react";
import { Projects } from "../components/projects";
import { ClientLogos } from "../components/client-logos";
import GithubRepos from "../components/github-repos";
import { PageTitle } from "../components/page-title";

export const metadata = {
  title: "Projects",
  description: "A collection of my projects and work.",
  alternates: { canonical: "/projects" },
};

export default function Page(): JSX.Element {
  return (
    <>
      <PageTitle title='Featured Projects' />
      <div className='max-w-5xl mx-auto px-6 pt-10 pb-20 sm:pb-28 flex flex-col gap-20'>
        <Projects />
        <ClientLogos />
        <GithubRepos />
      </div>
    </>
  );
}
