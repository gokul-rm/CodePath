# Verification record

- Built the standalone HTML and the React client for the Spring application. The standalone includes its styles, fonts, problem catalogue and JavaScript. Public profile requests still require internet.
- Ran 21 frontend tests using Node 22. These include duplicate visits, time zones, first acceptance, wrong answers, stale responses, import validation, topic matching, the three-plus-one plan, the catalogue and earlier revision rules.
- Built the Spring Boot application with Maven targeting Java 21. All six tests passed against H2 in MySQL compatibility mode. The integration test used a controlled provider to check account isolation, persistence, first visits, the sync cooldown and username changes.
- Tested the browser app against a public example profile. Counts and recent activity loaded. A LeetCode link opened its intended problem. The pending timer was shared with the company list. Checked narrow-screen navigation and layout.
- In an isolated browser test with a simulated provider, an old Coin Change acceptance stayed uncredited. A new acceptance changed the count from zero to one automatically, froze elapsed time at 28 seconds and remained verified after reload. No code was submitted to a real account. Test data is absent from the distributed app.

- Tested offline startup with network requests blocked. The standalone app opened a saved profile and also handled a fresh installation with no cached history. After reconnecting, real public totals and recent activity loaded. Status-only backups do not supply timestamps for verification. No personal profile backup is embedded in this source package.

## Remaining environment checks

Run against a dedicated MySQL 8 database before deploying. Verify the public providers from your own network and check a genuine resubmission using your own account. Provider uptime, caching and completeness vary. The optional remote code runner was not configured. This release includes source and a ready-to-open browser edition. It has no hosted backend.
