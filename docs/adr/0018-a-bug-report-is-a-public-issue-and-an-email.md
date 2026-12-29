# A bug report is a public issue and an email

A report used to open a GitHub issue from the phone, with a token shipped inside the app, where anyone could read it. The server now opens the issue, with a token of its own limited to the issues of this repository, and the app also prepares an email to the support that its author reads before sending. The issue is where bugs are followed, the email is how to answer someone. The repository is public: the form says so, and nothing in the issue tells who sent it.

## Consequences

- One of the two is enough. The form only stays open, with its text, when both fail, so that sending again does not open a second issue.
- The route is open to visitors, since a bug can prevent signing in. It is therefore limited in calls.
