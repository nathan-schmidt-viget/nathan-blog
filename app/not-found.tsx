import { PageHeader } from "app/components/page-header";

export default function NotFound() {
  return (
    <>
      <PageHeader title='404 - Page Not Found' />
      <div className='max-w-5xl mx-auto px-6 pt-10 pb-20 sm:pb-28'>
        <p className='text-lg'>The page you are looking for does not exist.</p>
      </div>
    </>
  );
}
