import { Projects } from "../components/projects";
import GithubRepos from "../components/github-repos";
import { PageHeader } from "../components/page-header";

export const metadata = {
  title: "Projects",
  description: "A collection of my projects and work.",
};

export default function Page(): JSX.Element {
  return (
    <>
      <PageHeader title='Featured Projects' />
      <div className='max-w-5xl mx-auto px-6 pt-10 pb-20 sm:pb-28 flex flex-col gap-20'>
        <Projects />
        <GithubRepos />
      </div>
    </>
  );
}
