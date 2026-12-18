# CommitSense

CommitSense is an open-source contribution intelligence platform designed to save developers time by simplifying the process of exploring GitHub repositories and discovering meaningful contribution opportunities.

Whether you're preparing for programs like **Google Summer of Code (GSoC)**, **LFX Mentorship**, or looking to contribute to open source independently, CommitSense helps you navigate repositories, identify promising issues, and find the right opportunities — all from one dashboard.

---

## Live Demo

🔗 https://commitsense-pi.vercel.app/

---

### Preview

<img width="1470" height="830" alt="Screenshot 2026-12-18 at 1 20 29 PM" src="https://github.com/user-attachments/assets/6f9b56ca-2a63-49b0-832c-1a3c59360951" />

---

## Features

### Repository Overview
- View repository description and basic information.
- Track stars, forks, open issues, and primary programming language.
- Check the last updated date.
- Get a quick snapshot of repository activity.

### Issue Intelligence
- Fetch and explore open issues from a repository.
- View issue labels, descriptions, comments, and assignees.
- Rank issues using a transparent recommendation scoring system.
- Highlight beginner-friendly issues and issues marked as `help wanted`.
- Consider issue activity, description quality, and linked pull requests when scoring.

### Pull Request Analytics
- Analyze open, merged, and closed pull requests.
- View pull request details and status.
- Understand repository contribution activity through PR statistics.

### Activity Dashboard
- View recent commits and contributor information.
- Explore commit activity through interactive charts.
- Identify active contributors and recent repository changes.

### Interactive Dashboard
- Clean dashboard interface with sidebar navigation.
- Separate sections for Overview, Issues, Pull Requests, and Activity.
- Responsive layout and interactive visualizations.

---

## Tech Stack

| Technology | Purpose |
|---|---|
| React.js | Frontend UI |
| Vite | Frontend development and build tool |
| Node.js | Backend runtime |
| Express.js | REST API |
| Axios | HTTP requests to GitHub API |
| GitHub REST API | Repository, issue, commit, contributor, and PR data |
| Recharts | Data visualization |
| CSS | Styling and responsive layout |

---

## Project Structure

```text
CommitSense/
│
├── backend/
│   ├── server.js
│   ├── package.json
│   └── ...
│
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── App.css
│   │   └── ...
│   ├── package.json
│   └── ...
│
├── .gitignore
├── vercel.json
└── README.md
```

---

## Getting Started

Follow these steps to run CommitSense locally.

### 1. Clone the repository

```bash
git clone https://github.com/anushka-codes1/CommitSense.git
```

### 2. Navigate to the project

```bash
cd CommitSense
```

### 3. Set up the backend

```bash
cd backend
npm install
```

Start the backend server:

```bash
npm run dev
```

The backend runs at:

`http://localhost:5001`

### 4. Set up the frontend

Open a new terminal:

```bash
cd frontend
npm install
```

Start the frontend:

```bash
npm run dev
```

Open the local URL displayed by Vite in your browser (typically `http://localhost:5173` or the next available port).

---

## How It Works

1. Enter the URL of a public GitHub repository.
2. CommitSense extracts the repository owner and name.
3. The Express backend sends requests to the GitHub REST API.
4. Repository details, commits, contributors, issues, and pull requests are retrieved.
5. The issue recommendation engine evaluates available issues using predefined scoring criteria.
6. The React dashboard displays the results through organized sections and interactive charts.

---

## Issue Recommendation System

CommitSense uses a rule-based scoring algorithm to help prioritize potentially suitable issues.

The scoring system considers factors such as:

| Criteria | Consideration |
|---|---|
| Good First Issue | Beginner-friendly contribution |
| Help Wanted | Maintainers are requesting contributions |
| Recent Activity | How recently the issue was updated |
| Assignee Status | Whether an assignee is listed |
| Description Quality | Whether the issue has a detailed description |
| Linked Pull Request | Whether an open PR is linked to the issue |

Each issue receives a score out of 100, along with reasons explaining its ranking.

**Note:** The score is a heuristic, not a guarantee that an issue is available or suitable for every contributor.

---

## Future Improvements

- [ ] AI-powered issue summaries.
- [ ] Personalized issue recommendations based on developer skills.
- [ ] Advanced repository health metrics.
- [ ] More detailed contributor analytics.
- [ ] GitHub authentication for personalized experiences.

---

## Project Goal

The goal of CommitSense is to make open-source contribution discovery more accessible by turning GitHub repository data into actionable insights.

Instead of manually navigating multiple GitHub pages, developers can use one dashboard to understand a repository and discover potential contribution opportunities.

---

## Author

**Anushka Mukherjee**

GitHub: [@anushka-codes1](https://github.com/anushka-codes1)

---

*Built to make open-source contribution discovery smarter and simpler.*
