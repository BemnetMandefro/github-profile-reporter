const GITHUB_API = "https://api.github.com";
const REQUEST_HEADERS = { "User-Agent": "github-profile-reporter" };

class GitHubUserNotFoundError extends Error {
  constructor(username) {
    super(`GitHub user not found: ${username}`);
    this.name = "GitHubUserNotFoundError";
    this.username = username;
  }
}

function checkResponse(response, username) {
  if (response.ok) {
    return;
  }

  const rateLimitRemaining = response.headers.get("x-ratelimit-remaining");
  const isRateLimited =
    response.status === 403 ||
    response.status === 429 ||
    rateLimitRemaining === "0";

  if (isRateLimited) {
    const error = new Error("GitHub rate limit reached. Try again later.");
    error.code = "RATE_LIMIT";
    throw error;
  }

  if (response.status === 404) {
    throw new GitHubUserNotFoundError(username);
  }

  const error = new Error(`GitHub returned an unexpected response (status ${response.status}).`);
  error.code = "HTTP_ERROR";
  throw error;
}

class GitHubReporter {
  constructor(username) {
    this.username = username;
  }

  async getReport() {
    const name = encodeURIComponent(this.username);
    const profileUrl = `${GITHUB_API}/users/${name}`;
    const reposUrl = `${GITHUB_API}/users/${name}/repos?per_page=10&sort=updated`;

    const [profileResponse, reposResponse] = await Promise.all([
      fetch(profileUrl, { headers: REQUEST_HEADERS }),
      fetch(reposUrl, { headers: REQUEST_HEADERS }),
    ]);

    checkResponse(profileResponse, this.username);
    checkResponse(reposResponse, this.username);

    const [profile, repos] = await Promise.all([
      profileResponse.json(),
      reposResponse.json(),
    ]);

    const repositories = repos.map((repo) => ({
      name: repo.name,
      language: repo.language || "No language listed",
      stars: repo.stargazers_count,
      url: repo.html_url,
    }));

    const totalStars = repositories.reduce((total, repo) => total + repo.stars, 0);
    const mostStarred =
      repositories.length === 0
        ? "None"
        : repositories.reduce((best, repo) => (repo.stars > best.stars ? repo : best)).name;

    return {
      username: profile.login,
      name: profile.name || profile.login,
      bio: profile.bio || "No bio provided",
      followers: profile.followers,
      publicRepos: profile.public_repos,
      repositoriesShown: repositories.length,
      repositories,
      totalStars,
      mostStarred,
    };
  }

  formatReport(report) {
    const line = "=".repeat(40);
    const thinLine = "-".repeat(40);

    const lines = [
      line,
      "        GITHUB PROFILE REPORTER",
      line,
      "",
      `Username: ${report.username}`,
      `Name: ${report.name}`,
      `Bio: ${report.bio}`,
      `Followers: ${report.followers}`,
      `Public repositories on GitHub: ${report.publicRepos}`,
      `Repositories shown: ${report.repositoriesShown}`,
      "",
      "RECENTLY UPDATED REPOSITORIES",
      thinLine,
    ];

    if (report.repositories.length === 0) {
      lines.push("No repositories returned.");
    } else {
    
      report.repositories.forEach((repo, index) => {
        lines.push(`${index + 1}. ${repo.name} | ${repo.language} | ${repo.stars} stars`);
        lines.push(`   ${repo.url}`);
      });
    }

    lines.push(
      thinLine,
      "",
      `Total stars in shown repositories: ${report.totalStars}`,
      `Most starred shown repository: ${report.mostStarred}`
    );

    return lines.join("\n");
  }
}

async function runReport(reporter) {
  console.log(`\nFetching report for ${reporter.username}...`);

  try {
    const report = await reporter.getReport();
    console.log(reporter.formatReport(report));
  } catch (error) {
    if (error instanceof GitHubUserNotFoundError) {
      console.log(error.message);
    } else if (error.code === "RATE_LIMIT" || error.code === "HTTP_ERROR") {
      console.log(error.message);
    } else if (error instanceof TypeError) {
      // fetch() rejected: the request never completed (network failure)
      console.log("Could not reach GitHub. Check your connection.");
    } else {
      console.log(`Something went wrong: ${error.message}`);
    }
  } finally {
    console.log("Report attempt finished.");
  }
}

async function main() {

  console.log("Starting GitHub Profile Reporter...");

  const reporter1 = new GitHubReporter("octocat");
  const reporter2 = new GitHubReporter("torvalds");

  await runReport(reporter1);
  await runReport(reporter2);
}

main();