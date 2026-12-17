import { useState } from "react";
import "./App.css";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";

function App() {
  const [repoUrl, setRepoUrl] = useState("");
  const [error, setError] = useState("");
  const [repository, setRepository] = useState(null);
  const [loading, setLoading] = useState(false);
  const [activity, setActivity] = useState(null);
  const [issues, setIssues] = useState([]);
  const [pulls, setPulls] = useState([]);
  const [pullCounts, setPullCounts] = useState({
    open: 0,
    merged: 0,
    closed: 0,
  });
  const [activeTab, setActiveTab] = useState("overview");

  const totalPRs = pulls.length;

  const mergeRate = totalPRs
    ? ((pullCounts.merged / totalPRs) * 100).toFixed(1)
    : 0;

  const openPRRatio = totalPRs
    ? ((pullCounts.open / totalPRs) * 100).toFixed(1)
    : 0;

  const prChartData = [
    { name: "Open", count: pullCounts.open },
    { name: "Merged", count: pullCounts.merged },
    { name: "Closed", count: pullCounts.closed },
  ];

  const commitChartData = activity
    ? Object.values(
        activity.commits.reduce((acc, commit) => {
          if (!commit.date) return acc;

          const date = commit.date.split("T")[0];

          if (!acc[date]) {
            acc[date] = { date, commits: 0 };
          }

          acc[date].commits += 1;
          return acc;
        }, {}),
      ).sort((a, b) => a.date.localeCompare(b.date))
    : [];

  const handleAnalyze = async (e) => {
    e.preventDefault();

    setError("");
    setRepository(null);
    setActivity(null);
    setIssues([]);
    setPulls([]);
    setPullCounts({ open: 0, merged: 0, closed: 0 });
    setActiveTab("overview");

    let owner;
    let repo;

    try {
      const url = new URL(repoUrl.trim());

      if (
        url.hostname !== "github.com" &&
        url.hostname !== "www.github.com"
      ) {
        throw new Error("Please enter a valid GitHub URL.");
      }

      const parts = url.pathname.split("/").filter(Boolean);

      if (parts.length !== 2) {
        throw new Error("Enter a repository URL with owner and name.");
      }

      owner = parts[0];
      repo = parts[1].replace(/\.git$/, "");
    } catch (err) {
      setError(err.message || "Invalid GitHub URL.");
      return;
    }

    setLoading(true);

    try {
      const baseURL = "http://localhost:5001/api";

      const [repoResponse, activityResponse, issuesResponse, pullsResponse] =
        await Promise.all([
          fetch(
            `${baseURL}/repository?owner=${encodeURIComponent(owner)}&repo=${encodeURIComponent(repo)}`,
          ),
          fetch(
            `${baseURL}/activity?owner=${encodeURIComponent(owner)}&repo=${encodeURIComponent(repo)}`,
          ),
          fetch(
            `${baseURL}/issues?owner=${encodeURIComponent(owner)}&repo=${encodeURIComponent(repo)}`,
          ),
          fetch(
            `${baseURL}/pulls?owner=${encodeURIComponent(owner)}&repo=${encodeURIComponent(repo)}`,
          ),
        ]);

      const [repoData, activityData, issuesData, pullsData] =
        await Promise.all([
          repoResponse.json(),
          activityResponse.json(),
          issuesResponse.json(),
          pullsResponse.json(),
        ]);

      if (!repoResponse.ok || !repoData.success) {
        throw new Error(repoData.message || "Could not fetch repository.");
      }

      if (!activityResponse.ok || !activityData.success) {
        throw new Error(activityData.message || "Could not fetch activity.");
      }

      if (!issuesResponse.ok || !issuesData.success) {
        throw new Error(issuesData.message || "Could not fetch issues.");
      }

      if (!pullsResponse.ok || !pullsData.success) {
        throw new Error(pullsData.message || "Could not fetch pull requests.");
      }

      setRepository(repoData.repository);
      setActivity(activityData);
      setIssues(issuesData.issues || []);
      setPulls(pullsData.pulls || []);
      setPullCounts(
        pullsData.counts || { open: 0, merged: 0, closed: 0 },
      );
    } catch (err) {
      setError(err.message || "Could not connect to backend.");
    } finally {
      setLoading(false);
    }
  };

  const tabs = [
    { id: "overview", label: "Overview", icon: "⌂" },
    { id: "issues", label: "Issues", icon: "◎" },
    { id: "pulls", label: "Pull Requests", icon: "⑂" },
    { id: "activity", label: "Activity", icon: "◷" },
  ];

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">CS</div>
          <div>
            <h2>Commit<span>Sense</span></h2>
            <p>Developer Intelligence</p>
          </div>
        </div>

        <p className="nav-heading">WORKSPACE</p>

        <nav className="side-nav">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              className={`nav-item ${activeTab === tab.id ? "active" : ""}`}
              onClick={() => setActiveTab(tab.id)}
              disabled={!repository}
            >
              <span className="nav-icon">{tab.icon}</span>
              {tab.label}
              {tab.id === "issues" && issues.length > 0 && (
                <span className="nav-count">{issues.length}</span>
              )}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-note">
            <span className="online-dot"></span>
            GitHub API connected
          </div>
          <p>CommitSense MVP</p>
        </div>
      </aside>

      <main className="dashboard">
        <header className="topbar">
          <div>
            <p className="breadcrumb">WORKSPACE / REPOSITORY ANALYSIS</p>
            <h1>
              {repository ? repository.fullName : "Repository Dashboard"}
            </h1>
          </div>

          {repository && (
            <a
              className="github-button"
              href={repository.htmlUrl}
              target="_blank"
              rel="noreferrer"
            >
              View GitHub ↗
            </a>
          )}
        </header>

        <section className="search-panel">
          <div>
            <h2>Analyze a repository</h2>
            <p>Enter a public GitHub repository to explore its intelligence.</p>
          </div>

          <form className="search-form" onSubmit={handleAnalyze}>
            <input
              type="url"
              placeholder="https://github.com/owner/repository"
              value={repoUrl}
              onChange={(e) => setRepoUrl(e.target.value)}
              required
            />
            <button type="submit" disabled={loading}>
              {loading ? "Analyzing..." : "Analyze Repository"}
            </button>
          </form>

          {error && <p className="error">{error}</p>}

          {loading && (
            <div className="loading-message">
              <span className="spinner"></span>
              Analyzing repository data from GitHub...
            </div>
          )}
        </section>

        {repository && (
          <>
            <section className="repository-banner">
              <div>
                <span className="eyebrow">ANALYZED REPOSITORY</span>
                <h2>{repository.fullName}</h2>
                <p>
                  {repository.description || "No description available."}
                </p>
              </div>
              <div className="language-pill">
                <span className="online-dot"></span>
                {repository.language || "Unknown language"}
              </div>
            </section>

            <section className="stats-grid">
              <div className="stat-card">
                <span className="stat-label">STARS</span>
                <h3>{repository.stars.toLocaleString()}</h3>
                <span className="stat-icon">★</span>
              </div>
              <div className="stat-card">
                <span className="stat-label">FORKS</span>
                <h3>{repository.forks.toLocaleString()}</h3>
                <span className="stat-icon">⑂</span>
              </div>
              <div className="stat-card">
                <span className="stat-label">OPEN ISSUES</span>
                <h3>{repository.openIssues.toLocaleString()}</h3>
                <span className="stat-icon">◎</span>
              </div>
              <div className="stat-card">
                <span className="stat-label">MERGE RATE</span>
                <h3>{mergeRate}%</h3>
                <span className="stat-icon">↗</span>
              </div>
            </section>

            <div className="mobile-tabs">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  className={activeTab === tab.id ? "active" : ""}
                  onClick={() => setActiveTab(tab.id)}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <section className="content-panel">
              {activeTab === "overview" && (
                <>
                  <div className="section-heading">
                    <div>
                      <span className="eyebrow">YOUR REPOSITORY</span>
                      <h2>Overview</h2>
                    </div>
                    <span className="updated-label">
                      Updated {new Date(repository.updatedAt).toLocaleDateString()}
                    </span>
                  </div>

                  <div className="overview-grid">
                    <div className="panel-card large-panel">
                      <div className="panel-title">
                        <div>
                          <h3>Commit Activity</h3>
                          <p>Recent repository commits</p>
                        </div>
                        <span className="mini-tag">LATEST 10</span>
                      </div>

                      <div className="chart-container">
                        <ResponsiveContainer width="100%" height={250}>
                          <BarChart data={commitChartData}>
                            <CartesianGrid
                              strokeDasharray="3 3"
                              stroke="#26364a"
                            />
                            <XAxis dataKey="date" stroke="#8293a8" />
                            <YAxis allowDecimals={false} stroke="#8293a8" />
                            <Tooltip />
                            <Bar
                              dataKey="commits"
                              fill="#38bdf8"
                              radius={[5, 5, 0, 0]}
                            />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    <div className="panel-card">
                      <div className="panel-title">
                        <div>
                          <h3>Pull Request Health</h3>
                          <p>Latest fetched PRs</p>
                        </div>
                      </div>

                      <div className="health-number">{mergeRate}%</div>
                      <p className="muted-text">Merge rate</p>

                      <div className="health-row">
                        <span>Open</span>
                        <strong>{pullCounts.open}</strong>
                      </div>
                      <div className="health-row">
                        <span>Merged</span>
                        <strong>{pullCounts.merged}</strong>
                      </div>
                      <div className="health-row">
                        <span>Closed</span>
                        <strong>{pullCounts.closed}</strong>
                      </div>
                    </div>

                    <div className="panel-card">
                      <div className="panel-title">
                        <div>
                          <h3>Issue Intelligence</h3>
                          <p>Contribution opportunities</p>
                        </div>
                        <button
                          className="text-button"
                          onClick={() => setActiveTab("issues")}
                        >
                          View all →
                        </button>
                      </div>

                      <div className="health-number">{issues.length}</div>
                      <p className="muted-text">Issues analyzed</p>
                      {issues.slice(0, 3).map((issue) => (
                        <div className="compact-item" key={issue.number}>
                          <span>#{issue.number}</span>
                          <p>{issue.title}</p>
                          <strong>{issue.score ?? 0}</strong>
                        </div>
                      ))}
                    </div>

                    <div className="panel-card">
                      <div className="panel-title">
                        <div>
                          <h3>Top Contributors</h3>
                          <p>By contribution count</p>
                        </div>
                        <button
                          className="text-button"
                          onClick={() => setActiveTab("activity")}
                        >
                          View all →
                        </button>
                      </div>

                      {(activity?.contributors || []).slice(0, 4).map((person) => (
                        <div className="contributor compact-contributor" key={person.username}>
                          <img src={person.avatar} alt={person.username} />
                          <div>
                            <a href={person.profile} target="_blank" rel="noreferrer">
                              {person.username}
                            </a>
                            <p>{person.contributions} contributions</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}

              {activeTab === "issues" && (
                <>
                  <div className="section-heading">
                    <div>
                      <span className="eyebrow">CONTRIBUTION OPPORTUNITIES</span>
                      <h2>Issue Intelligence</h2>
                      <p className="muted-text">
                        Issues ranked using CommitSense recommendation signals.
                      </p>
                    </div>
                    <span className="mini-tag">{issues.length} ISSUES</span>
                  </div>

                  {issues.length > 0 ? (
                    <div className="issues-grid">
                      {issues.map((issue) => (
                        <div className="issue-card" key={issue.number}>
                          <div className="issue-card-top">
                            <span className="issue-number">#{issue.number}</span>
                            <span className="recommendation-badge">
                              {issue.recommendation || "Not ranked"}
                            </span>
                          </div>

                          <h3>{issue.title}</h3>

                          <div className="recommendation-section">
                            <div className="recommendation-header">
                              <span className="recommendation-score">
                                {issue.score ?? 0}/100
                              </span>
                            </div>
                            <div className="score-bar">
                              <div
                                className="score-fill"
                                style={{
                                  width: `${Math.min(100, Math.max(0, issue.score || 0))}%`,
                                }}
                              ></div>
                            </div>
                            <h4>Why this issue is recommended</h4>
                            {issue.reasons?.length > 0 ? (
                              <ul className="recommendation-reasons">
                                {issue.reasons.map((reason, index) => (
                                  <li key={index}>✓ {reason}</li>
                                ))}
                              </ul>
                            ) : (
                              <p className="muted-text">No reasons available.</p>
                            )}
                            <p className="pr-status">
                              {issue.hasLinkedOpenPR === true
                                ? "Open linked PR detected"
                                : issue.hasLinkedOpenPR === false
                                  ? "No linked open PR detected"
                                  : "Linked PR status unknown"}
                            </p>
                          </div>

                          <p className="issue-description">
                            {issue.body
                              ? issue.body.slice(0, 180) +
                                (issue.body.length > 180 ? "..." : "")
                              : "No description provided."}
                          </p>

                          <div className="issue-labels">
                            {(issue.labels || []).map((label) => (
                              <span className="issue-label" key={label}>
                                {label}
                              </span>
                            ))}
                          </div>

                          <div className="issue-meta">
                            <span>{issue.comments} comments</span>
                            <span>
                              {issue.assignees?.length > 0
                                ? "Assigned"
                                : "Unassigned"}
                            </span>
                          </div>

                          <a
                            href={issue.url}
                            target="_blank"
                            rel="noreferrer"
                            className="issue-link"
                          >
                            View issue on GitHub ↗
                          </a>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="empty-state">No issues found for this repository.</p>
                  )}
                </>
              )}

              {activeTab === "pulls" && (
                <>
                  <div className="section-heading">
                    <div>
                      <span className="eyebrow">COLLABORATION ANALYTICS</span>
                      <h2>Pull Request Intelligence</h2>
                      <p className="muted-text">
                        Understand the repository's recent PR activity.
                      </p>
                    </div>
                    <span className="mini-tag">{totalPRs} ANALYZED</span>
                  </div>

                  <div className="pull-stats">
                    <div className="stat-card">
                      <span className="stat-label">OPEN</span>
                      <h3>{pullCounts.open}</h3>
                    </div>
                    <div className="stat-card">
                      <span className="stat-label">MERGED</span>
                      <h3>{pullCounts.merged}</h3>
                    </div>
                    <div className="stat-card">
                      <span className="stat-label">CLOSED</span>
                      <h3>{pullCounts.closed}</h3>
                    </div>
                  </div>

                  <div className="pr-analytics">
                    <div className="panel-card">
                      <p className="muted-text">Merge Rate</p>
                      <h3 className="health-number">{mergeRate}%</h3>
                      <span className="muted-text">Of fetched PRs</span>
                    </div>
                    <div className="panel-card">
                      <p className="muted-text">Open PR Ratio</p>
                      <h3 className="health-number">{openPRRatio}%</h3>
                      <span className="muted-text">Of fetched PRs</span>
                    </div>
                    <div className="panel-card">
                      <p className="muted-text">Total Analyzed</p>
                      <h3 className="health-number">{totalPRs}</h3>
                      <span className="muted-text">Latest updated PRs</span>
                    </div>
                  </div>

                  <div className="panel-card chart-panel">
                    <h3>PR Status Distribution</h3>
                    <div className="chart-container">
                      <ResponsiveContainer width="100%" height={250}>
                        <BarChart data={prChartData}>
                          <CartesianGrid
                            strokeDasharray="3 3"
                            stroke="#26364a"
                          />
                          <XAxis dataKey="name" stroke="#8293a8" />
                          <YAxis allowDecimals={false} stroke="#8293a8" />
                          <Tooltip />
                          <Bar
                            dataKey="count"
                            fill="#38bdf8"
                            radius={[5, 5, 0, 0]}
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  <div className="panel-card">
                    <h3 className="list-heading">Recent Pull Requests</h3>
                    {pulls.length > 0 ? (
                      <div className="data-list">
                        {pulls.map((pr) => (
                          <div className="data-row" key={pr.number}>
                            <div className="data-main">
                              <strong>#{pr.number} — {pr.title}</strong>
                              <p>{pr.author} · {new Date(pr.createdAt).toLocaleDateString()}</p>
                            </div>
                            <span className={`pull-status ${pr.state.toLowerCase()}`}>
                              {pr.state}
                            </span>
                            <a href={pr.url} target="_blank" rel="noreferrer">
                              ↗
                            </a>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="empty-state">No pull requests found.</p>
                    )}
                  </div>
                </>
              )}

              {activeTab === "activity" && (
                <>
                  <div className="section-heading">
                    <div>
                      <span className="eyebrow">DEVELOPMENT INSIGHTS</span>
                      <h2>Repository Activity</h2>
                      <p className="muted-text">
                        Recent commits and repository contributors.
                      </p>
                    </div>
                  </div>

                  <div className="panel-card">
                    <h3>Commit Activity</h3>
                    <div className="chart-container">
                      <ResponsiveContainer width="100%" height={280}>
                        <BarChart data={commitChartData}>
                          <CartesianGrid
                            strokeDasharray="3 3"
                            stroke="#26364a"
                          />
                          <XAxis dataKey="date" stroke="#8293a8" />
                          <YAxis allowDecimals={false} stroke="#8293a8" />
                          <Tooltip />
                          <Bar
                            dataKey="commits"
                            fill="#38bdf8"
                            radius={[5, 5, 0, 0]}
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  <div className="activity-columns">
                    <div className="panel-card">
                      <h3>Recent Commits</h3>
                      {(activity?.commits || []).map((commit, index) => (
                        <div className="activity-item" key={commit.url || index}>
                          <a href={commit.url} target="_blank" rel="noreferrer">
                            {commit.message}
                          </a>
                          <p>
                            {commit.author} ·{" "}
                            {commit.date
                              ? new Date(commit.date).toLocaleDateString()
                              : "Date unavailable"}
                          </p>
                        </div>
                      ))}
                    </div>

                    <div className="panel-card">
                      <h3>Top Contributors</h3>
                      {(activity?.contributors || []).map((person) => (
                        <div className="contributor" key={person.username}>
                          <img src={person.avatar} alt={person.username} />
                          <div>
                            <a href={person.profile} target="_blank" rel="noreferrer">
                              {person.username}
                            </a>
                            <p>{person.contributions} contributions</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </section>
          </>
        )}

        {!repository && !loading && (
          <section className="welcome-panel">
            <div className="welcome-icon">⌘</div>
            <h2>Your open-source intelligence workspace</h2>
            <p>
              Analyze a public GitHub repository to see its health,
              contribution opportunities, pull requests and development
              activity in one dashboard.
            </p>
            <div className="welcome-features">
              <span>Issue recommendations</span>
              <span>PR analytics</span>
              <span>Commit activity</span>
            </div>
          </section>
        )}

        <footer className="footer">
          CommitSense · Open Source Contribution Intelligence
        </footer>
      </main>
    </div>
  );
}

export default App;
