import { BlogPosts } from "app/components/posts";
import { PageHeader } from "app/components/page-header";

export const metadata = {
  title: "Blog",
  description: "Read my blog.",
};

export default function Page() {
  return (
    <>
      <PageHeader title='Blog' />
      <div className='max-w-5xl mx-auto px-6 pt-10 pb-20 sm:pb-28'>
        <BlogPosts />
      </div>
    </>
  );
}
