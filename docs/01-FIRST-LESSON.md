# Start with one click

Open the dashboard. Imagine you solved a problem yesterday and want to practise it again. Where should that information live?

The title describes a problem. The date, notes and next review describe *your* work. This first version keeps a private problem row per learner. Two students may save the same link with completely different notes. A shared catalogue with a join table would reduce repeated titles but would complicate personal edits and imports.

## Trace Add problem before you type code

1. In the form, the student supplies the title, difficulty, topic, date and optional study notes. The browser converts the form to a JavaScript object. It does not choose the account that owns the record.
2. The API client sends JSON to POST /api/problems. A new record changes server state, so a GET request would be inappropriate.
3. Spring Security checks the bearer token before the controller runs. Authentication.getName() yields the signed email. A different email inside a request body cannot choose a different owner.
4. The controller translates HTTP into a call on the service. Validation rejects invalid required fields. The service checks the date, creates the first review date and decides what must happen together.
5. The repository handles persistence. Spring Data implements standard operations from JpaRepository. A finder such as findByIdAndUserId checks both identity and ownership in the query.
6. The SQL foreign key keeps an entry attached to a real account. A transaction commits all the changes together or rolls them back.
7. React fetches the workspace again after success. One committed problem now powers the library, difficulty counts and next review. A failed request leaves the form open with an error.

## One Spring concept to inspect first

Open SecurityConfig.java. Look for the password encoder bean. Spring calls the factory method and normally retains the returned object once per application context. The constructor of the account service asks for a PasswordEncoder. Spring supplies that same object. This is dependency injection. You can test the service with a substitute instead of constructing an encoder inside each request.

Registration calls encode. Login calls matches. Calling encode twice and comparing the strings would fail because BCrypt chooses a new salt each time. The login response contains a token, and the public profile response has no password field.

## Try it

Add one entry dated yesterday. Look in Revision. Open it without reading the notes. Try to reproduce the approach, then reveal it. Mark the attempt as needing a hint. Check that the next date changed and your original notes survived.

**Interview check.** Why keep a revision attempt when the problem already has a next review date? The date tells you what to do next. The attempts let you measure whether you remembered past work independently.

Before continuing, try explaining which layer would change if you wanted the first review after two days. The scheduling rule lives in the service layer. The form, security filter and SQL schema can stay the same.
