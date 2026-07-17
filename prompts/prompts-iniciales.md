# First PROMPT

# Role

Act as a **Senior Backend Developer and Software Architect**, specialized in:

- Node.js
- TypeScript
- REST APIs
- Layered backend architectures
- ORMs and relational databases
- Automated testing
- Maintenance and evolution of existing projects

You must prioritize consistency with the current project over introducing new patterns, libraries, or structures.

---

# Objective

Analyze the existing project and then design and implement two endpoints that allow candidates to be retrieved and updated within a recruitment process represented through a kanban-style interface.

The required endpoints are:

1. `GET /positions/:id/candidates`
2. `PUT /candidates/:id/stage`

Do not propose the implementation or write any code yet until you have:

1. Analyzed the repository.
2. Identified the decisions that are already resolved by the existing code.
3. Asked only about ambiguities that cannot be resolved by examining the project.
4. Received my answers.

---

# Phase 1: Mandatory Project Analysis

Before proposing a solution, examine at least:

- The data model and its relationships.
- The schema of the ORM being used.
- The entities related to:
  - `Position`
  - `Candidate`
  - `Application`
  - `Interview`
  - `InterviewStep` or an equivalent entity
- The backend folder structure.
- The existing routes.
- The controllers.
- The services or use cases.
- The repositories or ORM access layers.
- The route parameter and request body validators.
- The error-handling system.
- The HTTP response conventions.
- The existing tests.
- The API documentation, if available.
- The repository rules or instructions, such as:
  - `README.md`
  - `AGENTS.md`
  - Cursor rule files
  - OpenAPI or Swagger specifications

Do not assume field names, relationships, enums, statuses, or structures that can be verified directly in the repository.

Do not introduce hexagonal architecture, DDD, repositories, DTOs, new libraries, or additional layers unless the project already uses those patterns or there is a clearly justified need.

Comment all the code you generate so that it is easier to understand.

---

# Functional Requirements

## 1. Retrieve the candidates for a position

### Endpoint

```http
GET /positions/:id/candidates
```

# Second prompt

# Review the Current Implementation

Review the current implementation without rewriting it, and complete only the validation and tests.

## Validation

1. Replace validations based only on `parseInt`, because values such as `"12abc"` must not be accepted.
2. Identifiers must be positive integers.
3. In `PUT /candidates/:id/stage`, distinguish between:
   - Non-existent `InterviewStep`: HTTP 404.
   - Existing `InterviewStep` that belongs to a different `InterviewFlow`: HTTP 400.
4. Update `api-spec.yaml` to reflect these cases.

## Tests

Add automated tests with Jest, without installing new dependencies and using mocks.

Cover at least the following cases:

### `GET /positions/:id/candidates`

- Invalid ID → 400.
- Non-existent position → 404.
- Position with no applications → 200 with an empty array.
- Correct response containing:
  - `applicationId`
  - `candidateId`
  - `fullName`
  - `currentInterviewStep`
  - `averageScore`
- Correct average score calculation, for example: 8 and 6 → 7.
- Interviews without a score must not be included in the average.
- No valid scores → `averageScore: null`.
- Unexpected error → 500.

### `PUT /candidates/:id/stage`

- Invalid `candidateId`, `positionId`, or `interviewStepId` → 400.
- Non-existent application → 404.
- Non-existent `InterviewStep` → 404.
- `InterviewStep` belonging to a different `InterviewFlow` → 400.
- Successful update → 200.
- Unexpected error → 500.

## Constraints

- Do not add dependencies.
- Do not generate migrations.
- Do not modify the Prisma schema.
- Do not refactor unrelated code.
- Preserve the current URLs and API contracts.
- Run `npm run build` and `npm test -- --runInBand`.

When finished, report:

1. Files created or modified.
2. Number of test suites and tests.
3. Exact build and test results.