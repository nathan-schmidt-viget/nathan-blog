import { BlogPosts } from "app/components/posts";
import { PageTitle } from "app/components/page-title";

export const metadata = {
  title: "Blog",
  description: "Read my blog.",
  alternates: { canonical: "/blog" },
};

export default function Page() {
  return (
    <>
      <PageTitle title='Blog' />
      <div className='max-w-5xl mx-auto px-6 pt-10 pb-20 sm:pb-28'>
        <BlogPosts />
      </div>
    </>
  );
}
