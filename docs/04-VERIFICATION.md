# Verification record

## Code Space and mock interviews · 17 December 2026

**Ready for local study. Public deployment still needs validation.** This update is based on CodePath commit 2274c69. It includes a standalone HTML build, the extension files and the connected Spring client.

- All 48 Node tests passed, including five checks for animated execution, operand snapshots, branch destinations, nested passes and short-circuit evaluation. Coverage includes the four interactive examples, array snapshots, Java integer division, branches, bounded loops, error handling, shuffled grading keys and rotation through 50 prompts.
- All seven Spring tests passed using H2 in MySQL compatibility mode. Two successive mixed sessions covered all five topics without repeats. The API rejected an invalid answer and returned zero for five skips. A separate test graded a shuffled round at 5/5 and rejected a second submission.
- Both npm builds succeeded. Vite flagged the main JavaScript bundle at over 500 kB before gzip. The production npm audit reported zero known vulnerabilities at test time.
- In the browser, a JavaScript sum over [3, 8, 1] returned 12. A pasted Java function received a suggested array and returned 7. A mixed round with two correct answers and three skips returned 2/5, displayed five follow-ups and recorded the score. The interview UI and final binary search comparison were checked at 375 px. The animated walkthrough was tested with a custom positive-only sum over [2, −1, 9]. It skipped the second item and returned 11. The reversal example showed 9 replacing 3 in the first slot.

### Full-window player

Both standalone entry points, the extension and connected UI were rebuilt. The visualiser was checked through a local browser preview at desktop and phone widths. Switching from Animation to Flowchart retained the same search result. Selecting 23 in the example returned index 5. A pasted positive-only sum over [−1, 4, 8] returned 12. The source drawer, full-screen control, array reversal and return to windowed mode were checked. The player keeps a full-window layout when the host declines browser fullscreen.

### Before a public launch

1. Test the Spring app with a dedicated MySQL instance, including restart, backup restoration and concurrent submissions. Provide secrets outside the source tree.
2. Verify a real accepted resubmission with the extension and the linked LeetCode account. Public providers, signed-in retrieval and the optional remote judge were not tested against live accounts in this update.
3. Set up HTTPS, request and sign-in limits, logging that excludes submitted code, monitoring and a retention policy for unfinished attempts. Check account recovery, database migrations and load with the expected user count. No public hosting changes were made.
4. Finish open quizzes before updating the server. Older sessions do not contain a question snapshot and will need restarting. Completed scores use the existing schema.

## Earlier verification record

- Built the standalone HTML and the React client for the Spring application. The standalone includes its styles, fonts, problem catalogue and JavaScript. Public profile requests still require internet.
- Ran 21 frontend tests using Node 22. These include duplicate visits, time zones, first acceptance, wrong answers, stale responses, import validation, topic matching, the three-plus-one plan, the catalogue and earlier revision rules.
- Built the Spring Boot application with Maven targeting Java 21. All six tests passed against H2 in MySQL compatibility mode. The integration test used a controlled provider to check account isolation, persistence, first visits, the sync cooldown and username changes.
- Tested the browser app against a public example profile. Counts and recent activity loaded. A LeetCode link opened its intended problem. The pending timer was shared with the company list. Checked narrow-screen navigation and layout.
- In an isolated browser test with a simulated provider, an old Coin Change acceptance stayed uncredited. A new acceptance changed the count from zero to one automatically, froze elapsed time at 28 seconds and remained verified after reload. No code was submitted to a real account. Test data is absent from the distributed app.

- Tested offline startup with network requests blocked. The standalone app opened a saved profile and also handled a fresh installation with no cached history. After reconnecting, real public totals and recent activity loaded. Status-only backups do not supply timestamps for verification. No personal profile backup is embedded in this source package.

## Remaining environment checks

Run against a dedicated MySQL 8 database before deploying. Verify the public providers from your own network and check a genuine resubmission using your own account. Provider uptime, caching and completeness vary. The optional remote code runner was not configured. This release includes source and a ready-to-open browser edition. It has no hosted backend.
