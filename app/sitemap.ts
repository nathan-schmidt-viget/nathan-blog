import { getAbout, getBlogPosts, getProjects } from "app/utils/utils";
import { explorations } from "app/explorations/explorations";

export const baseUrl = "https://nathanschmidt.netlify.app";

function newest(dates: string[]): string | undefined {
  return [...dates].sort().at(-1);
}

export default async function sitemap() {
  let blogs = getBlogPosts().map((post) => ({
    url: `${baseUrl}/blog/${post.slug}`,
    lastModified: post.metadata.publishedAt,
  }));

  let projects = getProjects().map((project) => ({
    url: `${baseUrl}/projects/${project.slug}`,
    lastModified: project.metadata.publishedAt,
  }));

  let hostedExplorations = explorations
    .filter(({ url }) => url.startsWith("/"))
    .map(({ url, date }) => ({
      url: `${baseUrl}${url}`,
      lastModified: date,
    }));

  // List pages change when something is added to them
  let routes = [
    {
      url: baseUrl,
      lastModified: getAbout().find(({ slug }) => slug === "about")?.metadata
        .updatedAt,
    },
    {
      url: `${baseUrl}/blog`,
      lastModified: newest(blogs.map((blog) => blog.lastModified)),
    },
    {
      url: `${baseUrl}/projects`,
      lastModified: newest(projects.map((project) => project.lastModified)),
    },
    {
      url: `${baseUrl}/explorations`,
      lastModified: newest(explorations.map(({ date }) => date)),
    },
  ];

  return [...routes, ...blogs, ...projects, ...hostedExplorations];
}
