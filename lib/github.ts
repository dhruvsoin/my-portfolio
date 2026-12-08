import { Octokit } from "@octokit/rest";
import type { Project } from "@/utils/types";

if (!process.env.GITHUB_TOKEN) {
    console.warn(
        "[GitHub] ⚠️  GITHUB_TOKEN is not set. Falling back to unauthenticated requests " +
        "(60 req/hr rate limit). Add GITHUB_TOKEN to Vercel → Environment Variables."
    );
}

const octokit = new Octokit({
    auth: process.env.GITHUB_TOKEN, // undefined = unauthenticated (rate-limited on Vercel)
    request: {
        // Force Next.js to revalidate this data every 30 seconds so the portfolio syncs fast
        fetch: (url: string, opts: RequestInit) => {
            return fetch(url, { ...opts, next: { revalidate: 30 } });
        },
    },
});


const GITHUB_USERNAME = "dhruvsoin"; // ← update to your actual GitHub username

export interface RepoInfo {
    name: string;
    description: string | null;
    html_url: string;
    stargazers_count: number;
    language: string | null;
    homepage: string | null;
    topics: string[];
    pushed_at: string | null;
}

export interface GitHubStats {
    publicRepos: number;
    totalStars: number;
    topLanguages: { language: string; count: number }[];
    repos: RepoInfo[];
}

/**
 * Fetch GitHub stats for the portfolio owner.
 * Called from a Server Component with ISR caching.
 */
export async function getGitHubStats(): Promise<GitHubStats> {
    try {
        const { data: allRepos } = await octokit.repos.listForUser({
            username: GITHUB_USERNAME,
            type: "owner", // owned repos only (excludes forks / org membership)
            per_page: 100,
            sort: "updated",
        });

        // Drop forks, archived repos and the profile README repo
        const repos = allRepos.filter(
            (r) =>
                !r.fork &&
                !r.archived &&
                r.name.toLowerCase() !== GITHUB_USERNAME.toLowerCase()
        );

        const totalStars = repos.reduce(
            (sum, repo) => sum + (repo.stargazers_count ?? 0),
            0
        );

        // Count languages
        const langMap: Record<string, number> = {};
        for (const repo of repos) {
            if (repo.language) {
                langMap[repo.language] = (langMap[repo.language] ?? 0) + 1;
            }
        }

        const topLanguages = Object.entries(langMap)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 5)
            .map(([language, count]) => ({ language, count }));

        const repoList: RepoInfo[] = repos.map((r) => ({
            name: r.name,
            description: r.description ?? null,
            html_url: r.html_url,
            stargazers_count: r.stargazers_count ?? 0,
            language: r.language ?? null,
            homepage: r.homepage ?? null,
            topics: r.topics ?? [],
            pushed_at: r.pushed_at ?? null,
        }));

        return {
            publicRepos: repos.length,
            totalStars,
            topLanguages,
            repos: repoList,
        };
    } catch (err) {
        console.error("[GitHub] Failed to fetch stats:", err);
        return {
            publicRepos: 0,
            totalStars: 0,
            topLanguages: [],
            repos: [],
        };
    }
}

/** Pull a short plain-text summary from a repo's README (first real paragraph). */
async function getReadmeSummary(repo: string): Promise<string | null> {
    try {
        const { data } = await octokit.repos.getReadme({
            owner: GITHUB_USERNAME,
            repo,
            mediaType: { format: "raw" },
        });
        const text = String(data);
        const paragraphs = text
            .replace(/<[^>]+>/g, " ") // strip html
            .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1") // md links/images -> text
            .split(/\n\s*\n/)
            .map((p) => p.replace(/[#>*_`|-]/g, " ").replace(/\s+/g, " ").trim())
            .filter((p) => p.length > 40 && !/^(badge|shield)/i.test(p));
        const first = paragraphs[0];
        if (!first) return null;
        return first.length > 220 ? first.slice(0, 217).trimEnd() + "…" : first;
    } catch {
        return null;
    }
}

/** Fetch the full README (raw markdown) for a repo, for the detail page. */
export async function getReadme(repo: string): Promise<string | null> {
    try {
        const { data } = await octokit.repos.getReadme({
            owner: GITHUB_USERNAME,
            repo,
            mediaType: { format: "raw" },
        });
        return String(data);
    } catch {
        return null;
    }
}

function repoToProject(r: RepoInfo, description: string): Project & { stargazers_count: number } {
    const tech = [...r.topics];
    if (r.language && !tech.some((t) => t.toLowerCase() === r.language!.toLowerCase())) {
        tech.unshift(r.language);
    }
    return {
        id: r.name,
        title: r.name.replace(/[-_]/g, " "),
        description,
        tech_stack: tech.slice(0, 6),
        github_link: r.html_url,
        demo_link: r.homepage || null,
        featured: r.stargazers_count > 0 || !!r.homepage,
        created_at: r.pushed_at ?? new Date().toISOString(),
        stargazers_count: r.stargazers_count,
    };
}

/** All projects from GitHub, newest activity first. Falls back to README text when a repo has no description. */
export async function getProjects(): Promise<(Project & { stargazers_count: number })[]> {
    const { repos } = await getGitHubStats();
    const projects = await Promise.all(
        repos.map(async (r) => {
            const desc = r.description?.trim() || (await getReadmeSummary(r.name)) || "No description yet — check the repository for details.";
            return repoToProject(r, desc);
        })
    );
    return projects.sort(
        (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
}

export async function getProject(id: string) {
    const all = await getProjects();
    return all.find((p) => p.id === id) ?? null;
}

export async function getFeaturedGitHubProjects(limit = 3) {
    const all = await getProjects();
    const featured = all.filter((p) => p.featured);
    return (featured.length ? featured : all).slice(0, limit);
}

export { GITHUB_USERNAME };
