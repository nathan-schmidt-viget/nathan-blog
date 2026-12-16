import type { JSX } from "react";
import { Board } from "./board";

const query = `
  {
    user(login: "nathan-schmidt-viget") {
      contributionsCollection {
        contributionCalendar {
          totalContributions
        }
      }
      pinnedItems(first: 6) {
        nodes {
          ... on Repository {
            id
            name
            url
            stargazerCount
            languages(first: 10) {
              nodes {
                name
              }
            }
          }
        }
      }
    }
  }
`;

interface GithubUser {
  contributionsCollection: {
    contributionCalendar: { totalContributions: number };
  };
  pinnedItems: {
    nodes: {
      id: string;
      name: string;
      url: string;
      stargazerCount: number;
      languages: { nodes: { name: string }[] };
    }[];
  };
}

async function getGithubUser(): Promise<GithubUser> {
  if (!process.env.GITHUB_TOKEN) {
    throw new Error("GITHUB_TOKEN is not configured");
  }

  const response = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
    },
    body: JSON.stringify({ query }),
    next: { revalidate: 3600 }, // Cache for 1 hour
  });

  if (!response.ok) {
    throw new Error(`GitHub API: ${response.status} ${response.statusText}`);
  }

  // GraphQL reports query errors in the body of a 200 response
  const { data, errors } = await response.json();
  if (errors || !data?.user) {
    throw new Error(`GitHub API: ${errors?.[0]?.message ?? "no user returned"}`);
  }

  return data.user;
}

export default async function GithubRepos(): Promise<JSX.Element> {
  try {
    const user = await getGithubUser();

    return (
      <div className='flex flex-col gap-8'>
        <div className='flex flex-wrap items-end gap-4'>
          <h2 className='text-4xl sm:text-5xl font-extrabold tracking-tighter'>
            GitHub Projects
          </h2>
          <p className='text-muted'>
            {user.contributionsCollection.contributionCalendar.totalContributions.toLocaleString()}{" "}
            contributions in the last year
          </p>
        </div>
        <div className='grid grid-cols-1 md:grid-cols-2 gap-6'>
          {user.pinnedItems.nodes.map((repo) => (
            <Board
              key={repo.id}
              href={repo.url}
              title={repo.name}
              headingLevel='h3'
              external
            >
                <div className='flex flex-wrap items-center gap-4 text-sm'>
                  <ul className='flex flex-wrap items-center gap-x-2 gap-y-1'>
                    {repo.languages.nodes.map((node) => (
                      <li key={node.name}>
                        {node.name}
                      </li>
                    ))}
                  </ul>
                  {repo.stargazerCount > 0 && (
                    <span className='flex items-center gap-1'>
                      <svg
                        xmlns='http://www.w3.org/2000/svg'
                        viewBox='0 0 16 16'
                        width='12'
                        height='12'
                        fill='currentColor'
                      >
                        <path d='M8 .25a.75.75 0 0 1 .673.418l1.882 3.815 4.21.612a.75.75 0 0 1 .416 1.279l-3.046 2.97.719 4.192a.751.751 0 0 1-1.088.791L8 12.347l-3.766 1.98a.75.75 0 0 1-1.088-.79l.72-4.194L.818 6.374a.75.75 0 0 1 .416-1.28l4.21-.611L7.327.668A.75.75 0 0 1 8 .25z' />
                      </svg>
                      {repo.stargazerCount}
                    </span>
                  )}
                </div>
            </Board>
          ))}
        </div>
      </div>
    );
  } catch (error) {
    console.error("Error fetching GitHub data:", error);
    return <div>Failed to load GitHub projects</div>;
  }
}
