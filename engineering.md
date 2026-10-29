# ExpenseMate --- Technical Design Document (TDD)

**Project:** ExpenseMate --- Personal Finance Management System\
**Document type:** Technical Design Document\
**Version:** 1.0\
**Status:** Initial implementation specification

------------------------------------------------------------------------

## 1. Purpose

This document defines a practical architecture for implementing
ExpenseMate, a personal finance management system. It is
intended to be read alongside `product.md`.

The most important architectural boundary is the AI Financial Assistant:
it uses an external Generative AI API through the backend, but it is
isolated from the application's financial database. It receives only
text the user explicitly submits in chat and never automatically
receives saved transactions, account balances, budgets, savings goals,
or analytics.

## 2. Proposed Technology Stack

Use the following default stack unless the existing project or
deployment environment requires a change:

-   **Frontend:** React with TypeScript.
-   **UI and styling:** A consistent component system using CSS modules,
    Tailwind CSS, or the styling system already established in the
    repository. Do not add multiple styling systems unnecessarily.
-   **Backend:** Node.js with Express and TypeScript.
-   **Database:** MySQL.
-   **Database access:** A maintained MySQL driver or ORM/query builder,
    selected once for the project.
-   **Authentication:** Server-managed sessions or short-lived access
    tokens with a secure refresh strategy. Choose one approach and
    implement it consistently.
-   **AI integration:** A server-side provider adapter for Google Gemini
    or OpenAI.
-   **Validation:** Shared schemas where practical; always validate
    requests on the backend.
-   **Testing:** Unit tests for calculations and services, integration
    tests for API routes and authorization, and basic end-to-end tests
    for critical flows.

Do not place API keys, database credentials, or other secrets in
frontend environment variables that are bundled into the client.

## 3. High-Level Architecture

``` text
Browser / Mobile-sized Web UI
            |
            | HTTPS / JSON
            v
React + TypeScript Frontend
            |
            v
Node.js + Express API
   |          |            |
   |          |            +--> AI Provider Adapter
   |          |                     |
   |          |                     +--> Gemini API OR OpenAI API
   |          |
   |          +--> Finance Services
   |                       |
   |                       v
   |                    MySQL
   |
   +--> Authentication, authorization,
        validation, rate limits, logging
```

**Mandatory separation:** The AI provider adapter must not import the
database client or finance repositories. The AI chat route must not call
transaction, budget, savings-goal, dashboard, or analytics services. No
model tools or function-calling capabilities should be enabled for
application actions.

## 4. Suggested Repository Structure

Adapt to the repository if it already exists; do not overwrite working
code just to match this layout.

``` text
expensemate/
  client/
    src/
      components/
      layouts/
      pages/
        auth/
        dashboard/
        transactions/
        budgets/
        savings-goals/
        analytics/
        ai-assistant/
        profile/
        settings/
        admin/
      services/
      hooks/
      types/
      styles/
  server/
    src/
      config/
      middleware/
      routes/
      controllers/
      services/
      repositories/
      validators/
      ai/
        providers/
        prompts/
      utils/
      app.ts
      server.ts
    tests/
  database/
    migrations/
    seeds/
  docs/
    product.md
    engineering.md
  .env.example
  README.md
```

Keep frontend and backend responsibilities separate. Use migrations for
schema changes and seed only non-sensitive demonstration data.

## 5. Core Data Model

Use a relational model with primary keys, foreign keys, timestamps, and
appropriate indexes. Use `DECIMAL` for currency values rather than
floating-point storage. Store dates consistently and define how the
user's local date is handled.

### 5.1 `users`

-   `id` --- primary key.
-   `name` --- display name.
-   `email` --- unique, normalized email.
-   `password_hash` --- secure password hash; never plaintext.
-   `role` --- constrained role such as `user` or `admin`.
-   `created_at`, `updated_at`.

Do not store bank credentials or payment-provider tokens.

### 5.2 `transactions`

-   `id` --- primary key.
-   `user_id` --- foreign key to `users`.
-   `type` --- `income` or `expense`.
-   `amount` --- `DECIMAL(12,2)` or suitable currency precision.
-   `category_id` --- foreign key to an allowed category.
-   `description` --- optional text.
-   `transaction_date` --- date or timestamp according to the chosen
    model.
-   `created_at`, `updated_at`.

Index `user_id`, `transaction_date`, and commonly filtered fields. Every
query must scope records to the authenticated user.

### 5.3 `categories`

-   `id` --- primary key.
-   `name`.
-   `type` --- income or expense.
-   `is_default` --- indicates a shared default category.
-   Optional `user_id` if user-created categories are supported.
-   `created_at`, `updated_at`.

Enforce valid category type and ownership rules in the service layer
and, where possible, in the database.

### 5.4 `budgets`

-   `id` --- primary key.
-   `user_id` --- owner.
-   `category_id` --- category.
-   `amount` --- `DECIMAL(12,2)`.
-   `period` --- a defined value such as monthly or weekly.
-   `start_date`, `end_date` or a clearly defined period representation.
-   `created_at`, `updated_at`.

Calculate spent and remaining amounts from the user's qualifying expense
records. Avoid storing duplicate totals unless there is a documented
reason.

### 5.5 `savings_goals`

-   `id` --- primary key.
-   `user_id` --- owner.
-   `name`.
-   `target_amount` --- `DECIMAL(12,2)`.
-   `current_amount` --- `DECIMAL(12,2)`, manually updated by the user.
-   `target_date` --- optional.
-   `created_at`, `updated_at`.

This is a manual goal tracker, not a bank-linked account and not a
money-transfer feature.

### 5.6 Optional `ai_chat_sessions` and `ai_chat_messages`

For the first version, chat can be kept in client memory if persistence
is not required. If persistence is added, use separate tables such as:

-   `ai_chat_sessions`: `id`, `user_id`, `created_at`.
-   `ai_chat_messages`: `id`, `session_id`, `role`, `content`,
    `created_at`.

Persist only what is necessary, disclose that chats are stored, protect
access by owner, and provide an appropriate deletion path. Do not copy
financial records into chat tables. Avoid storing full provider
request/response payloads in logs.

## 6. API Design

Use a versioned API prefix such as `/api/v1`. Return consistent JSON
responses and suitable HTTP status codes. The following routes are
proposed; adjust naming consistently during implementation.

### Authentication

-   `POST /api/v1/auth/register`
-   `POST /api/v1/auth/login`
-   `POST /api/v1/auth/logout`
-   `GET /api/v1/auth/me`

### Dashboard

-   `GET /api/v1/dashboard/summary`

The backend calculates the authenticated user's totals from their own
records.

### Transactions

-   `GET /api/v1/transactions`
-   `POST /api/v1/transactions`
-   `GET /api/v1/transactions/:id`
-   `PATCH /api/v1/transactions/:id`
-   `DELETE /api/v1/transactions/:id`

Support validated query parameters for date range, category, type,
search, sorting, and pagination.

### Categories

-   `GET /api/v1/categories`
-   `POST /api/v1/categories` if user-created categories are enabled.
-   Admin-only routes for shared-category management.

### Budgets

-   `GET /api/v1/budgets`
-   `POST /api/v1/budgets`
-   `PATCH /api/v1/budgets/:id`
-   `DELETE /api/v1/budgets/:id`

### Savings goals

-   `GET /api/v1/savings-goals`
-   `POST /api/v1/savings-goals`
-   `PATCH /api/v1/savings-goals/:id`
-   `DELETE /api/v1/savings-goals/:id`

### Analytics

-   `GET /api/v1/analytics/summary`
-   `GET /api/v1/analytics/category-breakdown`
-   `GET /api/v1/analytics/trends`

Every analytics endpoint must derive data only for the authenticated
user.

### AI Financial Assistant

-   `POST /api/v1/ai/chat`

Example request:

``` json
{
  "message": "I receive ₹12000 per month. Suggest a simple savings plan."
}
```

Example response:

``` json
{
  "reply": "You could start by setting a realistic savings target, listing essential costs, and reviewing the plan each month."
}
```

The example response is illustrative; actual responses come from the
configured provider. The request schema should accept only the user's
message and, if deliberately supported, explicitly selected optional
context. It must not accept a client-supplied user ID, database query,
transaction list, balance, budget, or arbitrary tool instruction as
trusted authority.

## 7. AI Provider Integration

### 7.1 Provider abstraction

Create a small interface, for example:

``` ts
export interface AIProvider {
  generateReply(message: string): Promise<string>;
}
```

Implement a provider adapter for the selected API. Keep
provider-specific SDK calls, model names, and request formats inside the
adapter. The chat controller should depend on the interface, not on a
particular provider's SDK.

Choose one provider for the first working version. Add a second adapter
only when needed and after the first integration is tested. Do not
assume a model name or API feature remains valid forever; use the
provider's current official documentation and configure the model via
server environment variables.

### 7.2 Request flow

1.  The user types a message in the AI chat screen.
2.  The frontend sends that message to `POST /api/v1/ai/chat`.
3.  The backend authenticates the user, validates the message length and
    content type, and applies rate limits.
4.  The AI controller sends only the message and a generic assistant
    instruction to the provider adapter.
5.  The adapter calls the configured external AI API using a server-side
    secret.
6.  The backend validates the returned text and sends a safe response to
    the frontend.
7.  The UI displays the reply and handles loading, timeout, and failure
    states.

### 7.3 Example system instruction

``` text
You are ExpenseMate's general financial education assistant.
Give clear, cautious, practical suggestions based only on the
message the user submits. Do not claim to know the user's actual
financial records. Do not request passwords, bank login details,
card numbers, or authentication codes. Do not execute transactions
or claim to change anything in the application. Explain uncertainty
where appropriate and encourage qualified professional advice for
high-stakes financial, tax, or investment decisions.
```

This instruction is a behavior guide, not a security boundary by itself.
Enforce privacy in the application architecture and request
construction.

### 7.4 AI privacy and security controls

-   Never call the finance repository or database from the AI adapter.
-   Never automatically append a user's dashboard summary, transaction
    history, budgets, savings goals, or profile to an AI request.
-   Do not enable tool/function calling that can invoke application
    operations.
-   Do not allow the AI to write to the database.
-   Keep API keys server-side and rotate them if exposed.
-   Use request size limits, timeouts, rate limits, and safe error
    messages.
-   Do not log API keys or full chat content by default.
-   Review the provider's current data-retention, privacy, and pricing
    terms before selecting it.
-   Inform users that messages they send are processed by the selected
    external AI provider.
-   Do not promise that third-party processing is private or
    zero-retention unless the provider's current terms support that
    claim.

## 8. Security Design

### Authentication and authorization

-   Hash passwords with a modern password-hashing algorithm and safe
    parameters.
-   Use secure cookies for session-based authentication, including
    `HttpOnly`, `Secure` in production, and an appropriate `SameSite`
    setting; apply CSRF protection where required.
-   If token authentication is selected, avoid long-lived tokens in
    browser local storage and implement a clear expiry/refresh strategy.
-   Check ownership on every transaction, budget, goal, and chat-history
    request.
-   Check the administrator role on every admin endpoint.
-   Never rely only on hiding buttons in the frontend.

### Input validation

-   Validate types, lengths, ranges, enum values, and required fields.
-   Reject negative or invalid amounts where the domain requires
    positive amounts.
-   Use parameterized database queries or a safe ORM.
-   Escape user-generated text when rendered.
-   Return generic errors without secrets or stack traces.

### Operational security

-   Use environment variables or a secret manager for credentials.
-   Commit `.env.example` with placeholder names only; never commit a
    real `.env`.
-   Configure CORS for known frontend origins.
-   Use HTTPS in deployment.
-   Apply rate limits to login, registration, and AI chat.
-   Keep logs free of passwords, tokens, API keys, and unnecessary
    personal financial data.

## 9. Environment Configuration

Provide a `.env.example` containing placeholder keys such as:

``` text
NODE_ENV=development
PORT=4000
DATABASE_URL=
SESSION_SECRET=
GEMINI_API_KEY=your_key_here
AI_MODEL=gemini-flash-latest
# AI_PROVIDER=openai
# AI_API_KEY=legacy_key_if_not_using_GEMINI_API_KEY
CLIENT_ORIGIN=http://localhost:5173
```

The exact database variables should match the chosen driver or ORM.
Never place `GEMINI_API_KEY`, `AI_API_KEY`, database passwords, or session secrets in
frontend-exposed variables. Do not commit actual values.

## 10. Error Handling

Return predictable errors, for example:

``` json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Please check the submitted fields."
  }
}
```

Use appropriate status codes: - `400` for invalid requests. - `401` for
unauthenticated requests. - `403` for unauthorized operations. - `404`
for missing or inaccessible resources. - `409` for relevant conflicts,
such as duplicate registration. - `429` for rate limits. - `502` or
`503` for an unavailable external AI service. - `500` for unexpected
server errors.

Do not return provider secrets, internal stack traces, or sensitive
database details.

## 11. Testing Strategy

### Unit tests

-   Currency and summary calculations.
-   Budget-period calculations.
-   Savings-goal progress calculations.
-   Request validation.
-   AI provider response parsing and error mapping.

### Integration tests

-   Registration and login.
-   CRUD operations and ownership enforcement.
-   Attempts to access another user's records.
-   Admin-only route protection.
-   AI route validation, rate limiting, and provider failure behavior.
-   Verify that AI requests do not contain transaction, balance, budget,
    goal, profile, or analytics data unless the user explicitly included
    relevant text in the chat message.

### End-to-end tests

-   Register/sign in → add transaction → verify dashboard and history.
-   Create budget → verify progress.
-   Create savings goal → verify progress.
-   Send AI message → receive a reply.
-   Verify that the AI chat cannot change transactions or execute
    financial actions.

Use mocked AI-provider responses for most automated tests so tests do
not require paid API calls or depend on external service availability.

## 12. Implementation Sequence

1.  Inspect the existing repository and identify framework, current
    files, and working features.
2.  Read `product.md` and this document before coding.
3.  Create an implementation plan with small, verifiable tasks.
4.  Establish environment configuration, database migrations, and API
    error conventions.
5.  Implement authentication and authorization.
6.  Implement transactions and the dashboard.
7.  Implement categories, budgets, and savings goals.
8.  Implement analytics.
9.  Implement the AI chat UI and provider adapter, keeping the strict
    data boundary.
10. Implement admin functions and audit-safe operational events.
11. Add tests, accessibility checks, responsive checks, and security
    review.
12. Update the README with setup, migration, seed, test, and run
    instructions.

Do not generate the entire application in one unreviewed step. Work
incrementally, run the project, and verify each milestone before
continuing.

## 13. Antigravity Agent Instructions

Before editing code:

1.  Inspect the current project files and report the existing stack and
    entry points.
2.  Read both `product.md` and `engineering.md`.
3.  Identify conflicts between the documents and the repository; ask
    before destructive changes.
4.  Propose an implementation plan and list any assumptions.
5.  Implement one milestone at a time.
6.  Run available tests and report actual results; never claim tests
    passed if they were not run.
7.  Do not remove existing working features without approval.
8.  Treat the AI data-isolation rules as mandatory acceptance criteria.
9.  Never expose secrets in frontend code, screenshots, logs, or
    commits.
10. Keep documentation updated when architecture or API contracts
    change.

## 14. Definition of Done

The technical implementation is complete when the core requirements are
implemented, the app runs using documented steps, protected resources
enforce ownership, tests cover critical behavior, secrets remain
server-side, and the AI Financial Assistant demonstrably receives only
the user's explicitly submitted chat message---not automatically
retrieved financial data.
