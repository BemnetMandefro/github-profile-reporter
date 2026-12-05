# GitHub Profile Reporter

## About the Project

A Node.js console application that fetches public GitHub data for two developers and prints a separate, readable report for each. It uses two public GitHub REST API endpoints:

- `GET https://api.github.com/users/USERNAME` (profile)
- `GET https://api.github.com/users/USERNAME/repos?per_page=10&sort=updated` (up to 10 recently updated public repositories)

## Features

- Reports on two public GitHub users.
- Lists recently updated public repositories (name, language, stars, link).
- Summarizes repository star counts (total stars and most-starred repository among the fetched ones).
- Handles missing users, rate limits, and network errors with clear messages.

## Technologies Used

- JavaScript
- Node.js 22 or later (built-in `fetch()`)
- GitHub REST API

## Week 2 Concepts Demonstrated

- **Promises:** `fetch()` and `response.json()` both return promises.
- **async/await:** `getReport()` is an `async` method that uses `await`.
- **Promise.all():** the profile and repository requests run in parallel.
- **try/catch/finally:** the calling code (`runReport`) catches errors and always prints `Report attempt finished.`
- **A custom error class:** `GitHubUserNotFoundError` is thrown on an HTTP 404.
- **A class with two separate instances:** `reporter1` (octocat) and `reporter2` (torvalds) are separate `GitHubReporter` instances.

### Alternative example using .then(), .catch(), and .finally()

The real program uses async/await. This is the same idea written with a promise chain:

```js
const reporter = new GitHubReporter("octocat");

reporter
  .getReport()
  .then((report) => {
    console.log(reporter.formatReport(report));
  })
  .catch((error) => {
    console.log(error.message);
  })
  .finally(() => {
    console.log("Report attempt finished.");
  });
```

### Asynchronous execution

- **Why can the program print a starting message before a `fetch()` result arrives?** `fetch()` returns a promise immediately and the network request continues in the background. JavaScript keeps running the next lines (like `console.log("Starting...")`), and the `await`ed result is handled later when it arrives.
- **Why does waiting for a network response not need a blocking loop?** Node.js uses an event loop. While a request is in flight, JavaScript is free to do other work. When the response arrives, the promise settles and the code after `await` resumes. A blocking loop would freeze the whole program and waste CPU.

### Promise states in the request flow

- **Pending:** right after `fetch(...)` is called, before GitHub responds.
- **Fulfilled:** GitHub responded (even with a 404) so `fetch()` fulfilled, or `response.json()` finished parsing the body.
- **Rejected:** the request could not complete (for example, no internet), so `fetch()` rejects and `Promise.all()` rejects, landing in `catch`.

### Why `Promise.all()` keeps result order

`Promise.all()` returns results in the same order as the promises in the array, not the order they finish. So `[profile, repos]` always maps to `[profileRequest, reposRequest]`, even if the repos request finishes first.

### Callbacks: synchronous vs asynchronous

The `map()`, `reduce()`, and `forEach()` callbacks are **synchronous**: they run immediately, one item at a time, while the array method is running. An **asynchronous** callback (like a `.then()` handler) is not run right away; it is queued and runs later, after the promise settles.

### 404 vs rate limit vs network failure

- **404:** the request completed and GitHub answered "this user does not exist". `fetch()` still fulfills, so the code checks `response.ok` and throws `GitHubUserNotFoundError`.
- **Rate limit:** the request completed but GitHub refused it (status 403/429 or `x-ratelimit-remaining` is `0`). The program shows a message and does **not** retry in a loop.
- **Network failure:** the request never completed, so `fetch()` rejects (a `TypeError`). The program shows "Could not reach GitHub. Check your connection."

### Class instance vs API response object

`reporter1` and `reporter2` are instances of `GitHubReporter` (created with `new`) and have the class's methods. The GitHub JSON response and the report returned by `getReport()` are ordinary JavaScript objects, not `GitHubReporter` instances.

## Questions

1. **Why can the profile and repository requests run in parallel?**
   Neither request needs the result of the other, so both can start at once with `Promise.all()`.

2. **Why do you `await response.json()` after awaiting `fetch()`?**
   `fetch()` resolves when the response headers arrive. Reading and parsing the body is a separate step that returns another promise.

3. **How does an HTTP 404 differ from a rejected `fetch()` request?**
   A 404 is a completed request with an unsuccessful status (the promise is fulfilled; check `response.ok`). A rejected `fetch()` means the request could not complete at all, such as a network failure.

4. **What does `this.username` refer to for each reporter instance?**
   The username given to that specific instance's constructor. `reporter1.username` is `"octocat"` and `reporter2.username` is `"torvalds"`, and they do not affect each other.

5. **Which callbacks appear in your program, and when do they run?**
   The `map()`, `reduce()`, and `forEach()` callbacks. They are synchronous and run immediately, during `getReport()` and `formatReport()`, after the data has already arrived.

## How to Run

1. Install Node.js 22 or later and connect to the internet.
2. Clone or download this repository.
3. Run: `node main.js`
4. To change the two usernames, edit the `new GitHubReporter(...)` lines in `main()` in `main.js`.

## Sample Output

(Paste a short successful run and one missing-user result here.)

## Author

Bemnet Mandefro

## Project Context

BeXpert, Week 2 Asynchronous JavaScript and Object-Oriented Basics (builds on Week 1 JavaScript Fundamentals)