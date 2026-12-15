import { Explorations } from "../components/explorations";
import { PageHeader } from "../components/page-header";

export const metadata = {
  title: "Explorations",
  description: "Experiments, demos, and things I'm playing with.",
};

export default function Page(): JSX.Element {
  return (
    <>
      <PageHeader title='Explorations' />
      <div className='max-w-5xl mx-auto px-6 pt-10 pb-20 sm:pb-28'>
        <Explorations />
      </div>
    </>
  );
}
