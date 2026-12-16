# Feature guide

The steps below follow the path of a student action. Begin with the problem each screen solves. Read only the files in that lesson, run its check, then try the suggested change.

## 1. Create an account

**Requirement and UI.** A student should see only their own study history. The form asks for a name at registration. Login needs only email and password.

**Data design and SQL.** Read the learners table in schema.sql. A generated id stays stable if the display name changes. The unique email constraint handles duplicate registrations even if two requests arrive at once. User.java maps the columns. The password hash and revocation counter are excluded from JSON.

**Request and code flow.** Follow Auth in App.jsx into services/api.js. Axios sends POST /api/users/register or /login. UserController validates Requests.Register or Login. UserService normalises email, checks UserRepository, and calls the password encoder. SecurityConfig creates the encoder and JWT decoder. Login issues an eight-hour token. The client attaches a bearer header to later requests. The server compares the signed version with the current account version. Logout increments that version.

**Test.** Try a duplicate email, a wrong password, and an old token after logout. Only correct credentials should establish a session.

**Alternative and refactoring.** A server session cookie is a reasonable alternative. It changes the browser credential and CSRF design. If you need device-only logout, track individual sessions instead of a single account version.

**Interview question.** Why perform an application check and keep the SQL unique constraint? The first gives fast feedback. The second resolves concurrent writes.

## 2. Build the dashboard

**Requirement and UI.** A learner needs a next action. The plan is actionable even when all metrics are zero. The weekly activity chart and difficulty counts come from the learner’s records.

**Data design and SQL.** Use learners, problems, reviews and completed attempts. A separate dashboard table would duplicate facts. Try this query using your own learner ID.

```sql
SELECT difficulty, COUNT(*) AS solved
FROM problems
WHERE user_id = 1
GROUP BY difficulty;
```

**Request and code flow.** A React effect loads GET /api/workspace after sign-in. StudyController gets the signed-in identity. StudyService calls the repositories and builds a Workspace record. The summarize function in frontend/src/utils/study.js groups solves, reviews and tests by date. Home in pages/Workspace.jsx renders those results. Saving a change fetches the workspace again.

**Test.** Record one problem yesterday, then a review today. Expect two active days. An abandoned quiz does not count.

**Alternative and refactoring.** The current small dataset is grouped in JavaScript. For large histories, move grouped counts to repository projections and paginate the list.

**Interview question.** Why avoid storing derived totals in React state? A second mutable copy can fall out of sync when records change.

## 3. Link a profile and build a library

**Requirement and UI.** Daily practice uses the public profile to prepare a revision set. Profile analysis shows overall counts and topic gaps. The library keeps editable private notes and a personal review schedule.

**Data design and SQL.** leetcode_profiles.user_id is unique because one account has one current snapshot. problems.user_id is a repeating foreign key because a student has many entries. Read LeetCodeProfile.java and Problem.java, then their repositories.

**Request and code flow.** POST /api/leetcode/analyze links a public handle and company. CoachController calls PublicProgress to get a snapshot. StudySync uses StudyProfileRepository to update the current learner's leetcode_study record. Each opened problem has a first visit and a list of pre-existing submissions. POST /api/leetcode/sync merges fresh records. React checks the merged list for a matching acceptance. See [the practice lesson](05-LEETCODE.md). The library sends POST /api/problems for an individual entry. The batch endpoint wraps import in a transaction.

**Test.** Enter an unknown profile. Check that earlier counts survive. Add a problem with a date in the future and check that it is rejected. Bookmark an entry and use the Saved filter.

**Alternative and refactoring.** If a problem catalogue becomes shared, split the problem definition from the user’s solve date, notes and schedule. Keep a snapshot separate from attempt evidence.

**Interview question.** Why can’t 200 accepted problems generate 200 useful revision records? Counts do not identify the titles, dates or approaches.

## 4. Review from memory

**Requirement and UI.** A first solve is different from remembering an approach. The review screen starts a timer and hides old notes. The student can reveal them after an attempt and record confidence and hints.

**Data design and SQL.** problems contains the current stage and next_review. reviews appends a dated observation for each attempt. A foreign key connects it to the original problem. Deleting the parent also removes the associated review history after confirmation.

**Request and code flow.** POST /api/revisions/{id}/submit reaches StudyService.review. The repository locks the owner-scoped row while it is updated. StudyRules.nextStage advances an unaided recall, steps back for partial recall and resets after help or forgetting. The service records the attempt and new date in one transaction.

**Test.** From stage zero, a remembered answer gives three days. A hint gives one day. Repeated independent recalls stop at sixty days.

**Alternative and refactoring.** Confidence is collected for reflection. It does not change this first algorithm. Compare later recall by confidence before using it in scheduling.

**Interview question.** What could fail if two writes were separate transactions? A saved review could coexist with a stale next date.

## 5. Select practice and assess answers

**Requirement and UI.** Each challenge explains the selected topic. A student can move between questions, skip, submit and review mistakes. The coding editor shows one public example.

**Data design and SQL.** attempts stores the owner, start, subject, duration and result. The versioned questions.json and coding.json files provide a small read-only curriculum. An unfinished session is excluded from scores. No model is required.

**Request and code flow.** StudyRules.pick checks due topics, weak performance, recent mistakes and goals. The first available matching exercise wins. A date-based fallback works on day one. POST /api/tests/start creates a session. AssessmentService returns prompts without answer keys in the connected app. POST /api/tests/{id}/submit checks ownership, elapsed server time and prior completion. Multiple-choice answers are graded on the server. JudgeClient sends code to a configured isolated service. A service outage produces an error without a grade.

**Test.** Submit once, then repeat the same request. Expect a conflict. In the standalone edition, check that ending a coding draft adds no score.

**Alternative and refactoring.** For a larger bank, store immutable question versions with attempt answers. For a high-volume judge, avoid keeping a database lock during the remote call by reserving a submission state first.

**Interview question.** Why not trust the JavaScript timer or score? A browser is controlled by the client. Grading and expiry need a server-side check.

## 6. Plan interviews and explain readiness

**Requirement and UI.** A student sets a company, source link, subject, date and weekly target. The roadmap prioritises a mock when the interview is within a week. Project milestones describe verifiable things to rehearse.

**Data design and SQL.** Learners stores one current goal. Four project checklist flags are encoded in the projects integer. Each toggle changes one bit. A separate goals table is a better fit for multiple simultaneous targets.

**Request and code flow.** PUT /api/users/profile accepts profile fields through Requests.Profile. UserService updates only allowed fields. Project completion counts for one quarter of readiness. The other three quarters use independent coding recall, the latest SQL score and the latest OOP score. Until a review exists, coding uses the latest DSA quiz, then a graded coding test if no quiz exists. Missing components count as zero. Analytics shows the evidence.

**Test.** Start at zero. Complete two project milestones and a perfect SQL round with no other activity. The calculation is (50 + 100 + 0 + 0) / 4, rounded to 38. This measures the chosen study rubric. It cannot predict hiring outcomes.

**Alternative and refactoring.** A rolling window could reduce sensitivity to the latest quiz. Compare it against later mock outcomes before changing the formula.

**Interview question.** Why display the components? They explain which activity can change the score and expose missing evidence.
