const express = require("express");
const cors = require("cors");
const axios = require("axios");

const app = express();

app.use(cors());
app.use(express.json());

async function hasLinkedOpenPR(owner, repo, issueNumber) {
  try {
    const response = await fetch(
      `https://api.github.com/repos/${owner}/${repo}/issues/${issueNumber}/timeline`,
      {
        headers: {
          Accept: "application/vnd.github+json",
          "X-GitHub-Api-Version": "2022-11-28",
        },
      },
    );

    if (!response.ok) {
      console.error("Timeline API error:", response.status);
      return null;
    }

    const timeline = await response.json();

    return timeline.some((event) => {
      return (
        event.event === "cross-referenced" &&
        event.source?.issue?.pull_request?.html_url &&
        event.source.issue.state === "open"
      );
    });
  } catch (error) {
    console.error("Linked PR detection failed:", error.message);
    return null;
  }
}

function calculateIssueScore(issue) {
  let score = 0;
  const reasons = [];

  // Safely handle labels returned by GitHub
  const labels = (issue.labels || []).map((label) =>
    (typeof label === "string" ? label : label.name || "").toLowerCase().trim(),
  );

  // Beginner-friendly label
  if (labels.includes("good first issue")) {
    score += 30;
    reasons.push("Marked as a good first issue");
  }

  // Help wanted label
  if (labels.includes("help wanted")) {
    score += 20;
    reasons.push("Maintainers are requesting help");
  }

  // Issue recency
  const updatedDate = new Date(issue.updatedAt);
  const daysSinceUpdate =
    (Date.now() - updatedDate.getTime()) / (1000 * 60 * 60 * 24);

  if (Number.isFinite(daysSinceUpdate) && daysSinceUpdate >= 0) {
    if (daysSinceUpdate <= 30) {
      score += 20;
      reasons.push("Updated within the last 30 days");
    } else if (daysSinceUpdate <= 90) {
      score += 10;
      reasons.push("Updated within the last 90 days");
    }
  }

  // Assignment status
  if ((issue.assignees || []).length === 0) {
    score += 10;
    reasons.push("No assignee is listed");
  }

  // Description completeness
  if (issue.body && issue.body.trim().length >= 200) {
    score += 15;
    reasons.push("Has a detailed description");
  }

  // Linked pull request status
  // Only score this when the backend has actually checked it.
  if (issue.hasLinkedOpenPR === false) {
    score += 5;
    reasons.push("No linked open pull request found");
  }

  // Recommendation level
  let recommendation;

  if (score >= 70) {
    recommendation = "Strong match";
  } else if (score >= 40) {
    recommendation = "Worth exploring";
  } else {
    recommendation = "Needs investigation";
  }

  return {
    score: Math.min(score, 100),
    recommendation,
    reasons,
  };
}

// Test route
app.get("/", (req, res) => {
  res.send("CommitSense Backend is running!");
});

// GitHub repository analysis route
app.get("/api/repository", async (req, res) => {
  try {
    const { owner, repo } = req.query;

    if (!owner || !repo) {
      return res.status(400).json({
        success: false,
        message: "Owner and repository name are required.",
      });
    }

    const response = await axios.get(
      `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`,
      {
        headers: {
          Accept: "application/vnd.github+json",
          "X-GitHub-Api-Version": "2022-11-28",
        },
      },
    );

    const data = response.data;

    res.json({
      success: true,
      repository: {
        name: data.name,
        fullName: data.full_name,
        description: data.description,
        stars: data.stargazers_count,
        forks: data.forks_count,
        openIssues: data.open_issues_count,
        language: data.language,
        updatedAt: data.updated_at,
        htmlUrl: data.html_url,
      },
    });
  } catch (error) {
    console.error("GitHub API Error:", error.response?.data || error.message);

    if (error.response?.status === 404) {
      return res.status(404).json({
        success: false,
        message: "Repository not found. Check the GitHub URL.",
      });
    }

    if (error.response?.status === 403) {
      return res.status(403).json({
        success: false,
        message: "GitHub API rate limit reached or access forbidden.",
      });
    }

    res.status(500).json({
      success: false,
      message: "Unable to fetch repository information.",
    });
  }
});

// Repository health route
app.get("/api/activity", async (req, res) => {
  try {
    const { owner, repo } = req.query;

    if (!owner || !repo) {
      return res.status(400).json({
        success: false,
        message: "Owner and repository are required.",
      });
    }

    const baseURL = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;

    const [commitsResponse, contributorsResponse] = await Promise.all([
      axios.get(`${baseURL}/commits?per_page=10`),
      axios.get(`${baseURL}/contributors?per_page=10`),
    ]);

    const commits = commitsResponse.data.map((item) => ({
      message: item.commit.message.split("\n")[0],
      author: item.commit.author?.name || item.author?.login || "Unknown",
      date: item.commit.author?.date || null,
      url: item.html_url,
    }));

    const contributors = contributorsResponse.data.map((item) => ({
      username: item.login,
      avatar: item.avatar_url,
      contributions: item.contributions,
      profile: item.html_url,
    }));

    res.json({
      success: true,
      commits,
      contributors,
    });
  } catch (error) {
    console.error("Activity API Error:", error.response?.data || error.message);

    res.status(error.response?.status || 500).json({
      success: false,
      message: "Could not fetch repository activity.",
    });
  }
});

app.get("/api/issues", async (req, res) => {
  try {
    const { owner, repo } = req.query;

    if (!owner || !repo) {
      return res.status(400).json({
        success: false,
        message: "Owner and repository are required.",
      });
    }

    const response = await axios.get(
      `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/issues`,
      {
        params: {
          state: "open",
          sort: "updated",
          direction: "desc",
          per_page: 30,
        },
      },
    );

    // GitHub's issues endpoint also returns pull requests.
    // Exclude them because we only want actual issues.
    const issues = response.data
      .filter((item) => !item.pull_request)
      .map((item) => ({
        number: item.number,
        title: item.title,
        body: item.body,
        labels: item.labels.map((label) => label.name),
        comments: item.comments,
        createdAt: item.created_at,
        updatedAt: item.updated_at,
        assignees: item.assignees.map((person) => person.login),
        url: item.html_url,
      }));

    const issuesWithPRStatus = await Promise.all(
      issues.map(async (issue) => {
        const hasLinkedPR = await hasLinkedOpenPR(owner, repo, issue.number);

        return {
          ...issue,
          hasLinkedOpenPR: hasLinkedPR,
        };
      }),
    );

    const rankedIssues = issuesWithPRStatus
      .map((issue) => ({
        ...issue,
        ...calculateIssueScore(issue),
      }))
      .sort((a, b) => b.score - a.score);

    res.json({
      success: true,
      total: issues.length,
      issues: rankedIssues,
    });
  } catch (error) {
    console.error("Issues API Error:", error.response?.data || error.message);

    res.status(error.response?.status || 500).json({
      success: false,
      message: "Could not fetch repository issues.",
    });
  }
});

app.get("/api/pulls", async (req, res) => {
  try {
    const { owner, repo } = req.query;

    if (!owner || !repo) {
      return res.status(400).json({
        success: false,
        message: "Owner and repository name are required.",
      });
    }

    const response = await axios.get(
      `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/pulls`,
      {
        params: {
          state: "all",
          sort: "updated",
          direction: "desc",
          per_page: 30,
        },
        headers: {
          Accept: "application/vnd.github+json",
          "X-GitHub-Api-Version": "2022-11-28",
        },
      },
    );

    const pulls = response.data.map((item) => ({
      number: item.number,
      title: item.title,
      author: item.user?.login || "Unknown",
      state: item.merged_at
        ? "Merged"
        : item.state === "open"
          ? "Open"
          : "Closed",
      createdAt: item.created_at,
      updatedAt: item.updated_at,
      mergedAt: item.merged_at,
      url: item.html_url,
    }));

    res.json({
      success: true,
      total: pulls.length,
      counts: {
        open: pulls.filter((pr) => pr.state === "Open").length,
        merged: pulls.filter((pr) => pr.state === "Merged").length,
        closed: pulls.filter((pr) => pr.state === "Closed").length,
      },
      pulls,
    });
  } catch (error) {
    console.error(
      "Pull Request API Error:",
      error.response?.data || error.message,
    );

    res.status(error.response?.status || 500).json({
      success: false,
      message: "Could not fetch pull requests.",
    });
  }
});

const PORT = 5001;

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
