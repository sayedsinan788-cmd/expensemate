# ExpenseMate --- Product Requirements Document (PRD)

**Project:** ExpenseMate --- Personal Finance Management System\
**Document type:** Product Requirements Document\
**Version:** 1.0\
**Purpose:** Personal finance management system\
**Status:** Initial implementation specification

------------------------------------------------------------------------

## 1. Product Overview

ExpenseMate is a personal finance management application that helps
users manually record income and expenses, organize transactions, set
budgets, define savings goals, and understand their financial habits
through summaries and analytics.

The application also includes an **AI Financial Assistant**: a
standalone, suggestion-based chatbot powered by an external Generative
AI API, such as Google Gemini or OpenAI. The chatbot gives general
financial guidance based only on what the user chooses to type into the
chat.

ExpenseMate is an educational project and is not intended to provide
regulated financial, investment, tax, or legal advice.

## 2. Product Goals

1.  Make it easy for users to record and review income and expenses.
2.  Help users organize spending with categories and budgets.
3.  Let users set savings goals and manually track progress.
4.  Present understandable summaries and charts based on data entered
    into ExpenseMate.
5.  Provide a separate AI chatbot for general financial suggestions.
6.  Protect user data and avoid unnecessary collection or access to
    sensitive financial information.

## 3. Target Users

-   Individuals and households who want to manage their day-to-day
    finances.
-   Users who want a simple way to record income, expenses, budgets, and
    savings goals.
-   Users who want general financial suggestions by voluntarily
    describing a situation to the AI chatbot.

## 4. Scope

### 4.1 In scope

-   User registration, login, logout, and profile management.
-   Dashboard with summaries based on ExpenseMate records.
-   Manually adding, viewing, editing, and deleting income and expense
    entries.
-   Transaction history with search, filters, and sorting.
-   Expense categories.
-   Budgets and budget-progress indicators.
-   Savings goals and manually updated progress.
-   Analytics and visual summaries based on recorded entries.
-   Settings and account preferences.
-   A standalone AI Financial Assistant using a server-side external AI
    API.
-   An admin area for authorized administration of users, categories,
    system activity, and basic maintenance, as permitted by the
    implementation and privacy rules.

### 4.2 Out of scope

-   Connecting to bank accounts, UPI apps, cards, or financial
    institutions.
-   Reading bank balances, bank statements, SMS messages, email
    receipts, or transactions automatically.
-   Sending the user's saved expense history, dashboard totals, bank
    details, or profile data to the AI provider automatically.
-   Letting the AI perform transactions, move money, edit budgets,
    create or delete records, or apply recommendations.
-   Automated investment execution or guaranteed financial advice.
-   Payments, lending, credit scoring, or other regulated financial
    services.

**Important privacy rule:** The AI chatbot must not query ExpenseMate's
database or receive stored financial data automatically. The chatbot can
use only the message and optional context that the user explicitly types
or deliberately selects to share in the chat. The backend must not
silently attach the user's profile, transaction history, budget, savings
goals, or dashboard data to AI requests.

## 5. User Roles

### 5.1 User

Can manage their own account, transactions, categories where allowed,
budgets, savings goals, dashboard, analytics, settings, and AI chat.

### 5.2 Administrator

Can manage application users, maintain shared categories, review limited
system-level operational activity, and perform basic maintenance. Admin
access must be authenticated and restricted by role.

Administrators should not be given routine access to users' transaction
descriptions or detailed personal financial records unless a clearly
documented, necessary administrative requirement exists. Avoid logging
sensitive financial content.

### 5.3 AI Financial Assistant

The AI is a service capability, not a privileged application user. It
can generate text suggestions from the user's explicitly submitted chat
message. It has no direct database privileges and cannot execute actions
inside ExpenseMate.

## 6. Functional Requirements

### FR-01: Registration and authentication

-   Allow users to register and sign in securely.
-   Validate required fields and show clear error messages.
-   Allow users to log out.
-   Protect authenticated screens and APIs.
-   Store passwords using a secure password-hashing method; never store
    plaintext passwords.

### FR-02: Dashboard

-   Show relevant totals for income, expenses, and remaining balance
    based on records the user has entered.
-   Show a recent-transactions section.
-   Show budget and savings-goal progress where data is available.
-   Show clear empty states for new users.
-   Refresh summaries when the user changes their own records.

### FR-03: Income and expense management

-   Let users create an income or expense entry.
-   Include amount, transaction type, category, date, and optional
    description.
-   Validate that amounts are positive and required fields are present.
-   Let users view, edit, and delete their own entries.
-   Ask for confirmation before destructive actions.
-   Keep each record associated with its owner.

### FR-04: Transaction history

-   Display the user's entries in a readable list.
-   Support filtering by date range, type, and category.
-   Support search and sorting where practical.
-   Provide useful empty and error states.
-   Enforce ownership on every read or mutation.

### FR-05: Categories

-   Provide useful default income and expense categories.
-   Allow authorized category management where supported.
-   Prevent a user from accessing another user's private data through
    category or transaction identifiers.

### FR-06: Budgets

-   Let users set a budget amount for a category and period.
-   Show the amount used and remaining, calculated from the user's own
    recorded entries for the relevant period.
-   Display a visual progress indicator.
-   Treat alerts as informational, not as financial transactions.
-   Do not send budget data to the AI automatically.

### FR-07: Savings goals

-   Let users define a goal name, target amount, optional target date,
    and manually maintained current amount.
-   Show progress toward the target.
-   Let users update or delete their own goals.
-   Do not connect goals to bank accounts or move money automatically.

### FR-08: Analytics

-   Show simple charts and summaries, such as spending by category and
    income versus expenses over time.
-   Calculate analytics from the user's ExpenseMate records only.
-   Handle empty data and invalid date ranges gracefully.
-   Keep chart labels understandable and accessible.
-   Do not transmit analytics to the AI provider unless the user
    explicitly copies relevant information into the chat.

### FR-09: AI Financial Assistant

-   Provide a dedicated chat screen with message bubbles, a text input,
    send action, loading state, error state, and suggested starter
    prompts.
-   Call an external Generative AI API through the ExpenseMate backend.
-   Support a configurable provider, initially Google Gemini or OpenAI.
-   Keep provider API keys on the server; never expose them in frontend
    code.
-   Send only the user's explicitly submitted message and a minimal,
    safe system instruction to the provider.
-   Do not include account profile details, stored transactions,
    balances, budgets, savings goals, or analytics automatically.
-   Provide general educational suggestions, explanations, and budgeting
    ideas based on what the user types.
-   Make it clear that the assistant may be wrong and is not a
    substitute for a qualified professional.
-   Do not allow the model to call application tools, execute actions,
    or access the database.
-   Handle API timeouts, rate limits, unavailable providers, and
    malformed responses gracefully.
-   Avoid logging full chat content or sensitive information by default.
-   Tell users not to enter passwords, bank credentials, card numbers,
    or other highly sensitive information.

**Example:** If a user types, "I receive ₹12,000 per month and want to
save more," the assistant may offer a general savings plan based on that
message. It must not look up the user's actual income or expenses from
ExpenseMate.

### FR-10: Settings and profile

-   Let users view and update permitted profile information.
-   Provide basic preferences and logout.
-   Do not request bank credentials or payment-account access.
-   Keep AI-provider configuration in server environment variables or
    server-side configuration, not user-facing settings.

### FR-11: Administration

-   Restrict admin pages and operations to authorized administrators.
-   Support user and shared-category management.
-   Record security-relevant administrative events without unnecessarily
    recording sensitive financial details.
-   Do not expose all user financial records by default.

## 7. Non-Functional Requirements

### Security and privacy

-   Use HTTPS in deployed environments.
-   Hash passwords securely.
-   Validate and sanitize inputs on the server.
-   Use authorization checks on every protected resource.
-   Keep API keys and database credentials in environment variables or a
    secret manager.
-   Apply rate limiting to authentication and AI endpoints.
-   Avoid sending personal financial records to third-party AI services.
-   Use minimal, privacy-conscious logs.
-   Provide a way to handle account deletion and associated user-owned
    records in accordance with the project implementation.

### Usability

-   Use a consistent visual design across all screens.
-   Support common mobile and desktop viewport sizes.
-   Provide clear labels, helpful validation, loading states, and empty
    states.
-   Make primary actions easy to find.

### Reliability

-   Handle failed network requests without losing unsaved form input
    where practical.
-   Show clear errors without exposing stack traces or secrets.
-   Validate critical calculations on the backend.

### Maintainability

-   Separate UI, business logic, data access, and external AI
    integration.
-   Use reusable components and documented API contracts.
-   Keep environment-specific configuration outside source code.

## 8. Core Screens

1.  Splash / welcome screen.
2.  Registration and login.
3.  Dashboard.
4.  Add or edit income/expense.
5.  Transaction history.
6.  Budgets.
7.  Savings goals.
8.  Analytics.
9.  Profile.
10. Settings.
11. AI Financial Assistant.
12. Admin area (authorized administrators only).

Use a consistent navigation system and design language throughout the
application.

## 9. Acceptance Criteria

The product is acceptable for the initial project version when:

-   A user can register or sign in and access only their own records.
-   A user can add, view, edit, and delete their own income and expense
    records.
-   Dashboard totals and transaction history reflect saved records
    correctly.
-   Budget and savings-goal progress can be created and reviewed.
-   Analytics display understandable summaries based on recorded data.
-   The AI chat calls a supported provider through the backend and
    displays a response.
-   The AI request contains only the user's explicitly submitted chat
    message and required generic instructions; no saved financial data
    is attached automatically.
-   API keys are absent from frontend bundles and client-visible network
    requests.
-   AI failures, loading states, and empty states are handled.
-   The AI cannot modify records or execute financial actions.
-   Protected APIs validate authentication, ownership, and roles.

## 10. Implementation Priorities

### Priority 1 --- Core foundation

-   Project setup and consistent UI system.
-   Authentication and authorization.
-   Database schema and user-owned transaction CRUD.
-   Dashboard and transaction history.

### Priority 2 --- Personal finance features

-   Categories.
-   Budgets.
-   Savings goals.
-   Analytics.
-   Profile and settings.

### Priority 3 --- AI and administration

-   Server-side AI provider integration.
-   AI chat interface and privacy checks.
-   Admin functions.
-   Error handling, security review, and testing.

## 11. Assumptions and Open Implementation Choices

-   Keep the architecture practical and easy to understand and maintain.
-   Use a relational database such as MySQL unless the existing project
    environment requires another choice.
-   Use one provider first (Gemini or OpenAI), but design the
    integration so another provider can be added without rewriting the
    chat UI.
-   Do not invent bank integrations or automatic financial-data access.
-   Confirm framework and deployment constraints before implementation
    if an existing codebase is already present.

## 12. Definition of Done

A feature is done when its UI, backend validation, authorization,
persistence, error handling, and relevant tests are complete; it follows
the privacy rules in this PRD; and it has been checked against the
acceptance criteria.
