# CodePath · LeetCode interview preparation

CodePath builds a daily practice set around a LeetCode profile and target company. Return from a problem to verify a fresh acceptance, review your elapsed time and see which topic to practise next.

## Run the React workspace

The interface uses React 19 and Tailwind CSS. The [React components](frontend/src/components) and [pages](frontend/src/pages) are shared by the Vite app, the Spring client and the extension. For a browser-only workspace with no sign-in or database, run these commands with Node 22.12+.

```sh
cd frontend
npm ci
npm run dev:local
```

Open the URL shown by Vite. Pick any number in the dashboard’s binary search tree, then choose **Explore in Code Space** to inspect the same search. Use **Ctrl K** or **⌘ K** to find a page or saved problem. Select a day on the activity chart for its breakdown. LeetCode linking is optional.

**Build and test.** Run `npm test` for the logic tests and `npm run test:ui` for the responsive browser checks with Chrome installed. `npm run build` creates the connected Vite client. `npm run build:local` compiles React and Tailwind for Spring, the extension and the two optional single-file downloads. Those downloads are generated from the React source.

## Code Space and mock interviews

Open **CodePath-Space.html** for the full-window visualiser. It includes the complete study app. The back control returns to your dashboard. For the usual CodePath start screen, open **CodePath-Prep.html** and choose **Code Space** or **Mock interviews** from the dashboard or navigation. Both work without a LeetCode connection in this edition.

**Code Space** opens on a live binary search comparison. Select a number to run a new search, or choose another example from the menu at the top. Animation shows the data moving, and Flowchart shows the current operation and its outcomes. Both views follow the same timeline. Press F to toggle full screen, Space to play or pause, and the left or right arrow key to step when the scene has focus. The settings menu includes a reduced-motion option. The sky illustration, fonts and simulation are bundled in each HTML file. The moving lines connect input values to a decision or operation. The green path is the chosen outcome, and the dashed path is skipped. Watch the pointer labels and remaining range as the search narrows. Use **Restart** to replay from the first input, the pass menu to jump between iterations, and **Code** to see the current source line. Click an executed line to jump to its next visit, or choose **Steps** to explore the execution history. Select **Paste code**, paste a single Java or JavaScript function and check the suggested inputs. Select **Visualise code**. Play, pause, move one step at a time or scrub to any step. You can also transfer a snippet from **Solution review**. This local simulator supports numeric and boolean expressions, flat arrays, simple loops and branches. It has no access to host functions. Classes with multiple methods, recursion, strings and arbitrary library calls are outside its scope. Arrays are limited to 100 items and a trace to 1,000 steps, with additional work and memory bounds. Treat the trace as a learning aid. Verify the solution with a compiler or test runner.

**Mock interviews** offers a ten-minute mixed round or a five-minute topic round. Each has five questions. Completed mixed rounds rotate through 50 distinct scenarios before repeating. Each answer includes a rationale and a follow-up for spoken practice. Use the unanswered question shortcut to return to a skipped question. After grading, choose **Missed** to focus on mistakes. Only the selected options count toward the score.

See [verification and release limits](docs/04-VERIFICATION.md) before hosting the server.

## Choose your version

| Version | How to open it | Verification and review |
| --- | --- | --- |
| Browser extension | [Load the extension folder](docs/06-AUTO-REVIEW.md) and open CodePath from the toolbar | Public activity and optional automatic analysis of your own signed-in submissions |
| Standalone | Download CodePath-Prep.html and open it in a browser | Public activity and local analysis of pasted code |
| React and Spring Boot | Follow the setup below | Public activity with a MySQL study journal and local analysis of pasted code |

For **automatic source review**, enable **Auto-review** on the extension dashboard. It checks your signed-in account, reads matching accepted code when available and estimates time and space locally. The dashboard always distinguishes estimates from LeetCode's measured runtime and memory. It never publishes your solutions. See the [walkthrough, privacy notes and rebuild steps](docs/06-AUTO-REVIEW.md).

## Appearance

New workspaces follow your system theme. Use the header to switch between white and black, or open **Settings → Appearance** to choose **White**, **Black** or **System**. Choose a Forest, Clay, Ochre or Ink accent. Compact lists fit more questions on screen. Reduce motion starts visualisations paused. The Code Space landscape can be turned off independently. Your browser remembers these choices when local storage is available.

In **Company prep**, combine topic, difficulty and text filters, sort questions or use **Pick a question** to select from your current results. Bookmark questions to revisit with **Saved**. This list stays in your browser and is separate from solved problems.

On Profile analysis, select a topic or use Practise now to open a daily set. Switch between Most solved and Priority to compare your most practised topics with topics relevant to your target company. The sync indicator opens the latest connection details.

## Try the app

Open **CodePath-Prep.html** in a recent browser with internet access. On a phone, download the file and choose Chrome or another browser that runs local HTML. A document viewer can suppress JavaScript. If the browser blocks local file requests, serve the file over localhost or use the full app below.

1. Select **Connect LeetCode**. Enter your public LeetCode username or profile link and choose a dream company. Select **Analyse my profile**. You can also explore the company shortlists first.
2. **Daily practice** selects a topic using your recent attempts, known solves and the company shortlist. Select **Dynamic Programming** to practise it now. You get three review problems and one related challenge when enough history is available. If you have fewer than three known solves, the remaining slots become challenges.
3. Select **Solve** and submit on LeetCode using the linked username. Return to CodePath. The problem stays pending until a new Accepted submission appears for that problem on the same study day. Reopening the question keeps the original start time.
4. **Profile analysis** compares practice counts and flags topics with unresolved attempts. Choose a topic to practise it. **Company prep** filters questions by difficulty, title, topic and prior progress.
5. To recover older solves, expand **Add your full problem history**. If available, save your own signed-in [problem status JSON](https://leetcode.com/api/problems/all/) and choose that file in CodePath. It remains in this browser. An imported status cannot earn today's verification.

If the profile provider is unavailable, the standalone app opens a starter plan for the chosen company. It retries automatically. A previously saved profile can still supply review questions during an outage. A fresh Accepted result is required to complete a timed question. The Spring edition requires a successful lookup to link a new account.

The browser edition uses local storage. Changing browsers, clearing storage or moving the file can start a different workspace. The separate Spring edition uses its own accounts and database. Keep both on trusted devices. Browser notes can be exported from My problems. Quizzes are self-study exercises. Code judging requires the optional server integration.

## What the evidence means

An earlier acceptance makes a problem eligible for review. The two public data providers expose limited recent activity, so a missing problem is labelled **Not seen in history**. The app reserves **Unsolved in import** for explicit problem statuses in your own file. Recent public acceptances take precedence. The lists for 28 companies are curated snapshots of community reports. Each list links to its source and can change over time.

CodePath checks on return and retries pending activity while visible for up to two hours. It also checks after a reconnect and periodically while idle. Provider failures slow retries. A private profile, cached results or submissions outside the public window can leave progress pending. Public verification establishes activity on a handle. The extension separately checks the signed-in account before reviewing private code.

See [How LeetCode practice works](docs/05-LEETCODE.md) for the algorithm, data flow, limitations and a worked example.

## Run the full stack

Use Java 21, Maven 3.9+ and MySQL 8. Use Node 22.12+ for frontend development. You need access to Maven Central and the npm registry on the first build. Use a new empty database. The schema initializer creates tables and does not upgrade an older schema.

### 1. Create the database

Open MySQL Workbench as an administrator. Replace the example password with a unique local value.

```sql
CREATE DATABASE codepath CHARACTER SET utf8mb4;
CREATE USER 'codepath'@'localhost' IDENTIFIED BY 'replace-with-a-unique-password';
GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, REFERENCES, INDEX
  ON codepath.* TO 'codepath'@'localhost';
```

Read **backend/src/main/resources/schema.sql**. Spring applies it on startup. If the account is on a different host, set DB_URL and DB_USER accordingly. Study dates use Asia/Kolkata by default. Change STUDY_ZONE to your Java time zone ID to use another day boundary.

### 2. Start the API

From an extracted project directory in PowerShell, run the following. The password is read without echo. JWT_SECRET is a fresh random key. Keep the same secret in your local environment to preserve sessions across restarts. Never commit real secrets.

```powershell
Set-Location backend
$env:DB_PASSWORD = [System.Net.NetworkCredential]::new('', (Read-Host 'Database password' -AsSecureString)).Password
$key = New-Object byte[] 32
$rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
$rng.GetBytes($key)
$rng.Dispose()
$env:JWT_SECRET = [Convert]::ToBase64String($key)
mvn test
mvn spring-boot:run
```

The API listens on 127.0.0.1 at port 8080. If you prefer IntelliJ, open backend/pom.xml, select the Java 21 SDK, supply the same environment variables to the run configuration and run CodePathApplication. The tests use H2 in MySQL mode only in test scope.

**Fast path.** A compiled React client is included in backend/src/main/resources/static. Once Spring is running, open http://127.0.0.1:8080/ to use the connected app. You only need Node to edit or rebuild the React client.

### 3. Start React for development

Open a second terminal at the project root.

```powershell
Set-Location frontend
npm install
npm test
npm run dev
```

Open the local URL printed by Vite. Create an account. Vite proxies /api to the local Spring process. To check the production bundle, run **npm run build** and **npm run preview**. For a single application, copy the rebuilt frontend/dist contents into backend/src/main/resources/static, then restart Spring or package it with mvn package. A separately hosted client needs a same-origin reverse proxy for /api. The backend is configured for local development.

## Learn one file at a time

Start with [the first lesson](docs/01-FIRST-LESSON.md). Then use [the feature guide](docs/02-FEATURE-GUIDE.md) and [the API lab](docs/03-API-LAB.md). Each lesson includes a requirement, UI decision, persistence model, request path, test and refactoring exercise.

## What is connected

- Register, log in and log out through Spring Security. BCrypt stores password hashes. A signed JWT identifies each account. Logging out ends all current sessions for that account.
- Save, edit, bookmark, search, filter, review and delete solved problems. Sort by solve date, next review or title. JSON import accepts a list of 1 to 200 entries. See the expandable example inside the library.
- Review intervals are 1, 3, 7, 15, 30 and 60 days. Recall is self-reported. Notes stay hidden until you request them.
- Java recommendations prioritise due topics, low accuracy, recent mistakes and your selected focus when a matching exercise exists. Seven coding exercises include four test cases each. The bank contains ten scenarios per topic. Each mixed round draws one from each topic.
- SQL and OOP practice use multiple choice. Mock interviews are timed technical knowledge checks. Explanations come from the question bank. No model or speech evaluation is involved.
- Company practice ranks questions from interview reports using the learner's history. The Roadmap page manages the interview date and project milestones.
- PublicProgress reads recent submission records and totals. StudySync keeps a separate activity journal for each signed-in learner. The daily planner and verification rules are shared by the two React editions.
- Optional judging uses a trusted, separately isolated Judge0-compatible HTTPS service. Leave JUDGE_URL unset to keep it off. Set JUDGE_URL to the service base URL and optionally JUDGE_KEY for X-Auth-Token only after reviewing the provider, supported language IDs and limits. The endpoint must support synchronous submissions with networking disabled. Code is sent externally only when you submit to a configured judge. No submitted code runs in the Spring process. The complexity hint describes a reference solution.
- This is a learning project. Before public use, plan TLS, abuse controls, account recovery, access logging without secrets, database migrations, backups, service monitoring and a security review. The app reads personal study history in one request, suitable for a small library.

## Project map

| Directory | Responsibility |
| --- | --- |
| frontend/src/components | CodePath logo and original desk illustration |
| frontend/src/pages | Dashboard, goals, library, revision, timed sessions and results |
| frontend/src/services | Axios client and separate local study adapter |
| frontend/src/utils | Calendar, import checks and score calculations |
| backend/src/main/java/org/codepath/backend | Controllers, services, repositories, entities, DTOs and security |
| backend/src/main/resources | Schema, configuration, assessment bank and coding exercises |
| backend/src/test | Spring integration and rule checks |
| frontend/test | Node tests for calendar, analytics, imports and scheduling |

The build uses React with JavaScript, React Router, Axios, Tailwind utilities and custom CSS. Spring Boot runs as one application. MySQL is the runtime database. Third-party license notices for the bundled standalone app are included.
