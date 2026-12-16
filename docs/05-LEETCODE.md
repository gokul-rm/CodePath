# From a LeetCode username to a verified daily set

For the optional signed-in extension, see [Solution review](06-AUTO-REVIEW.md). This chapter covers public verification.

## Start with the question

A learner solved Coin Change two weeks ago. Today they open it again to revise. The total number of distinct solved questions can stay the same after another successful submission. How would you detect the revision?

Track a new event. You need the profile handle, problem slug, opening time, submission time and status. A slug is the stable part of a LeetCode problem URL, such as `coin-change`. The problem title can be displayed in a different format.

## The interface

The learner enters a public profile and target company. The dashboard puts today's topic and questions first. The profile page explains the evidence for each recommendation. The company page shows reported interview questions with source links. All three screens use the same visit records. There is no manual completion button for LeetCode.

## Data model

| Record | Why it exists |
| --- | --- |
| learners | Owns the signed-in account, interview goal and preferences. |
| leetcode_profiles | Stores the current handle and aggregate difficulty totals. The unique user ID gives each learner one current profile. |
| leetcode_study | Uses the learner ID as both primary key and foreign key. Its journal stores public submission events, timestamps, topic totals and tracked visits. |
| problems and reviews | Hold personal notes and recall exercises. These are separate from accepted LeetCode submissions. |

Read **backend/src/main/resources/schema.sql** alongside **entity/StudyProfile.java**. The SQL foreign key prevents a journal being attached to a nonexistent learner. The JPA repository provides storage and a lock during a journal update. The service decides which events to keep. Its network call happens before the locked database operation.

A single journal is a compact starting point for a personal project. At a larger scale, normalise events into a submissions table with a unique key on learner, slug, timestamp and result. Use a visits table keyed by learner, problem and day. That makes time-range queries and aggregate SQL easier. Give each linked profile a separate identity if you need to preserve several accounts for one learner.

## Trace an action through the code

1. Open **frontend/src/pages/Coach.jsx**. Onboard collects a username and company. Question renders an ordinary LeetCode link so the learner can use the real editor.
2. **hooks/useCoach.js** controls connection, date rollover, daily plan caching, timers and refresh. A fresh profile uses recent accepted problems as evidence. The optional imported status list stays in browser storage. The standalone edition calls the public providers using **services/publicProfile.js**.
3. The connected app uses **services/api.js** to send authenticated JSON to Spring. **controller/CoachController.java** gets the learner from the authenticated principal. Accepting a learner ID from a form would let someone ask for another learner's data.
4. **service/PublicProgress.java** checks totals, rejects future timestamps and distinguishes mixed feeds from accepted-only feeds. **service/StudySync.java** merges events, retains up to 20,000 and writes through **repository/StudyProfileRepository.java**. A different handle starts a new server journal.
5. **utils/coach.js** builds evidence, picks the questions and checks events. Both app editions share these pure functions. Read **frontend/test/coach.test.js** to see each edge case without starting React.

## How a topic wins

Recent unresolved attempts carry the most weight. A target company's shortlist, relative practice volume and the availability of three review candidates also matter. The planner prefers a topic with three known solves and a remaining challenge. It avoids the last two recommended topics when another matching topic is available. Choose a topic manually to override the recommendation.

The planner sorts reviews by topic match, known tags, target company and age. It gives new challenges priority when a status file confirms they are unsolved. Unresolved attempts, company matches and difficulty influence the remaining order. A daily tie-breaker keeps a chosen set stable. Topic coverage uses the higher of public tag counts and known distinct matches so overlapping sources are not added twice. The optional public topic list extends the catalogue. When tags are absent, a title mentioning an array or tree can inform a review grouping. Title guesses are labelled and excluded from skill counts.

## Worked example

Assume an imported profile shows Climbing Stairs, House Robber and Coin Change as accepted. Min Cost Climbing Stairs is marked unattempted. On a dynamic programming day the first three are reviews and the fourth is a new exercise.

| Event | Effect |
| --- | --- |
| An earlier acceptance at 8.15 am | Makes Coin Change a review candidate. |
| Open Coin Change at 9.00 am | Saves the original opening time and known events. |
| Wrong answer at 9.06 am | Keeps the question pending. |
| Reopen at 9.08 am | Preserves the original timer. |
| Accepted at 9.12 am | Records twelve minutes even if the feed arrives later. |
| A later acceptance at 9.20 am | Keeps the first successful elapsed time. |

The standalone uses the device date. The server uses STUDY_ZONE, which defaults to Asia/Kolkata. The clock measures elapsed time, including breaks. If the provider exposes only an older result, the app keeps waiting. Never infer success from a click, a status import, or an increased total. These rules track public activity for study. They do not authenticate ownership or certify an assessment.

## Data sources and boundaries

- [LeetCode Stats](https://github.com/faisal-shohag/leetcode_api) supplies aggregate counts and recent submissions when available.
- [Alfa LeetCode API](https://github.com/alfaarghya/alfa-leetcode-api) supplies public counts, accepted submissions, topics and problem metadata. Its default accepted feed is limited to recent results. Network requests omit LeetCode credentials.
- **frontend/src/utils/catalog.json** contains the 501-question catalogue, source date and 28 company selections. Each company entry links to its CrackedPrep report. The Zoho page also links to [GrindLens](https://www.grindlens.dev/companies/zoho). These lists guide practice and cannot predict a future interview.
- A local problem status snapshot needs a matching user_name and stat_status_pairs with problem slugs and statuses. Import only your own problem status JSON. A session cookie, saved password or raw browser data is never needed.

## Interview questions

1. Why use the problem slug and a timestamp together? A slug identifies the exercise. The timestamp distinguishes a new submission from an older attempt.
2. Why make the open request idempotent? A retry or second click should preserve elapsed time.
3. How can two tabs cause lost updates? Both can read the same old journal and overwrite each other. The server locks the journal during the update. The standalone edition is best used in one CodePath tab.
4. What should happen during an outage? Keep the last reliable snapshot, show the pending state and slow down retries.
5. Why avoid a skill percentage based on solved totals? Totals omit failed attempts, recency, hints and problem difficulty. Show the evidence and let the learner choose a topic.

For a refactoring exercise, change one priority weight in makePlan and add a test that explains when the preferred topic should change. Keep the acceptance rule unchanged.
