# Trace a study session

Start Spring and Vite using the README. For a manual API check in Postman, set a local base variable to http://127.0.0.1:8080/api. Use JSON bodies. The two account entry points are public. For all other requests, choose Bearer Token and paste the token from your local login response. Do not share it or commit it.

## 1. Register

POST /users/register

```json
{"fullName":"Test Student","email":"student@example.test","password":"Use-Your-Own-Password"}
```

Expect a token. The response should never contain a hash. POST /users/login accepts email and password. GET /users/profile returns the current learner. PUT /users/profile updates the display name, weekly goal, company, focus, source URL, target date and project checklist. Send the current settings with the fields you changed.

## 2. Add a problem

POST /problems

```json
{
  "title":"Breadth-first traversal",
  "difficulty":"Medium",
  "topic":"Graphs",
  "solvedOn":"2025-01-07",
  "language":"Java",
  "pattern":"Queue",
  "notes":"Mark each node when it enters the queue.",
  "timeComplexity":"O(V + E)",
  "spaceComplexity":"O(V)",
  "bookmarked":true
}
```

Copy the returned id. The first review should be dated January 8, 2025. GET /problems returns your list. PUT /problems/{id} accepts a complete problem form. DELETE /problems/{id} deletes that entry and its reviews. POST /problems/import accepts an object containing an entries array of forms.

## 3. Practise recall

POST /revisions/{id}/submit

```json
{"outcome":"Remembered","hints":0,"confidence":4,"seconds":96}
```

GET /workspace returns the updated list, review history, assessment summaries, profile counts, current study day and daily exercise selection. Compare nextReview with day. Expect three days after the first unaided recall.

## 4. Take a test

POST /tests/start with an object containing kind set to SQL, OOP, Java, DSA, Systems, Mock or Daily. Use the returned session id.

POST /tests/{id}/submit

```json
{"answers":[1,2,0,1,2]}
```

Each index starts at zero. A skipped question is -1. The sample answers apply to the SQL set. Daily code submissions require a configured isolated runner and a body with language and code. Do not include any secrets in the solution.

## 5. Check the account boundary

Create a second test account. Its GET /workspace should not contain the first learner’s problems. Send a request for the first learner's problem using the second account. Expect 404. POST /users/logout invalidates tokens for the signed-in account.

## Public activity and timing

Use the same bearer token as for the other exercises. Substitute your own username for HANDLE.

| Request | JSON body | Expected result |
| --- | --- | --- |
| POST /leetcode/analyze | `{"leetcodeUsername":"HANDLE","company":"Zoho"}` | A profile, recent records, skill counts when available and the study time zone |
| POST /leetcode/open | `{"leetcodeUsername":"HANDLE","slug":"coin-change"}` | The first visit today and a baseline of earlier submissions |
| POST /leetcode/sync | `{"leetcodeUsername":"HANDLE"}` | An updated feed or the cached feed within the 20-second cooldown |
| GET /workspace | No body | The saved feed, study day, notes and assessment history |

Call open twice and compare started. Repeat sync after a fresh accepted submission. Look for an event whose slug matches and whose timestamp is later than started. A failed attempt must leave the question pending. The mobile and desktop clients apply the same verification rule.

## Older aggregate endpoint

POST /leetcode/connect accepts an object with leetcodeUsername. Use your own public profile. GET /leetcode/profile returns the saved snapshot. A missing profile is reported as 404. An incomplete or failed upstream response is reported as 502.

## Regression checklist

- Empty account, duplicate email, wrong password, logged-out token and account separation.
- JSON import failure leaves existing entries intact. A bookmark edit leaves the schedule intact.
- An assisted attempt resets the interval. A fully remembered attempt advances it.
- A repeated quiz submission is rejected. End an ungraded code draft and check that it has not entered Analytics.
- Check navigation, dark mode, long titles and the date and topic fields on a narrow screen.
