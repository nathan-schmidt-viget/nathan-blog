import { getBlogPosts, getProjects } from "app/utils/utils";
import { explorations } from "app/explorations/explorations";

export const baseUrl = "https://nathanschmidt.netlify.app";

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

  let routes = ["", "/blog", "/projects", "/explorations"].map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date().toISOString().split("T")[0],
  }));

  return [...routes, ...blogs, ...projects, ...hostedExplorations];
}
