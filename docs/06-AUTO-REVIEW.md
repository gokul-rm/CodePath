# Verification and local solution review

## Start here

1. Extract the project. In Chrome, open chrome://extensions. In Edge, use edge://extensions. Enable Developer mode, choose **Load unpacked** and select the **extension** directory containing manifest.json. The included files are built. You can inspect the source and rebuild them first.
2. Sign in at [LeetCode](https://leetcode.com/) in the same browser profile. Open the CodePath toolbar icon. Link that username, choose a company and select **Analyse my profile**.
3. Under **Daily practice → Solution review**, enable **Auto-review** once. Use the extension dashboard for this workflow. Its local storage is separate from a downloaded HTML file and the Spring account.
4. Open a question from the daily set or company list. Submit normally on LeetCode, then return to CodePath. Wait for the verification result. The extension never submits on your behalf.

## What qualifies

A click records the first opening time of the day. The initial event keys form a baseline. Return, focus, history restore and reconnect events request a check. The app only credits an Accepted result for the linked profile and the exact problem that is newer than the opening time, on that study date, outside the baseline and no later than the current time. A second click preserves the first timer. An increased profile total, imported file, pasted code or wrong answer cannot complete it.

For example, a learner opens Two Sum at 10.00 am, submits a wrong answer at 10.04, gets Accepted at 10.07 and improves the solution at 10.12. The timer reads seven minutes. The latest available review describes the 10.12 submission. Today's set gains one check. The cumulative count can stay unchanged for a review.

## How the parts connect

- **useCoach.js** owns the visit, day boundary, refresh lock and retry schedule. A return can bypass the normal interval. An in-flight check can queue a follow-up. Rapid focus and visibility events share a check.
- **ownReview.js** runs signed-in reads only in the extension dashboard when enabled. It requests the signed-in username and activity from LeetCode and compares that identity to the linked profile. It selects the latest qualifying submission for each visited problem and requests up to three new details per check. A repeated result reuses its analysis. It checks the account again, the slug, timestamp and Accepted status before passing code to the estimator.
- **complexity.js** reads text locally. It considers loop depth, search steps, collections and sorting. It returns a likely time and extra-space bound or an explanation of the uncertainty. It never executes source. Nested loops might use different dimensions or share a moving pointer. Recursion, hidden library costs and data-dependent work can require manual analysis.
- **SubmissionReview.jsx** shows submission time, available runtime and memory measurements, language, estimated bounds and assumptions. Milliseconds and megabytes describe a judge run. Big-O describes growth as the input changes.
- **CoachController, PublicProgress and StudySync** cover the Spring edition. The controller identifies the signed-in learner. The service validates and merges public events. The repository locks the learner's journal during updates. No new SQL table is needed for private source. The extension retains only local summaries and never sends the solution to Spring.

## Privacy and limits

The extension requests host access for LeetCode and the two public activity services. It has no cookie-reading permission, page injection, remote scripts or background polling. Only the LeetCode origin receives the browser-managed sign-in on account requests. Public fallbacks send the username without credentials. CodePath saves study data and estimates in browser storage, so use a private browser profile. Turn off Auto-review to stop signed-in checks. Remove the extension to clear its workspace.

LeetCode may change its website queries or deny access. Browser policy, sign-in state, feed delays and the limited recent submission window can also prevent a match. Check that the right username is linked. Use the sync details to diagnose. If details are unavailable, an independently verified acceptance still counts. **Check code locally** accepts a pasted solution and clears the field when collapsed. CodePath never asks for a session cookie. Respect [LeetCode's terms](https://leetcode.com/terms/).

## Rebuild and test

From the frontend directory run npm install, npm test and npm run build:local. The last command generates the generic HTML, extension bundle and Spring static assets. From backend run mvn test. Spring tests use H2 and a simulated public provider. Frontend tests use deterministic account and submission fixtures. A live end-to-end test requires your own accepted submission and a browser where LeetCode permits the signed-in reads.

Interview exercise — Why are the timer and review based on different events? The first acceptance measures time to solve. The latest acceptance reflects improvements. Why verify identity twice? A browser can switch accounts between requests.
