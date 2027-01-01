# GENZCLOUD API Specification

**Build. Deploy. Ship.** | Hosted Developer Beta | Contract v0.1.0

A machine-readable [OpenAPI 3.1 specification](openapi.json) for the supported public GENZCLOUD CLI/SDK API and a read-only static API Explorer. This is an intentionally conservative subset, rather than a full export of private platform routes.

[GENZCLOUD](https://genzcloud.site/) · [Developer Docs](https://docs.genzcloud.site/) · [CLI](https://github.com/genzcloud-dev/genzcloud-cli) · [JavaScript SDK](https://github.com/genzcloud-dev/genzcloud-sdk-js) · [Status](https://genzcloud.site/status)

## View and build

Requires Node.js 22.12+.

~~~sh
npm ci
npm run validate
npm test
npm run build
npm run dev
~~~

Open the local address printed by the server (default http://127.0.0.1:4179/). Static output is generated in dist/. The explorer supports offline search, method and authentication filters, schemas and copyable illustrative request/response examples.

**The Explorer never sends API requests.** It contains no credential field, authorization dialog or live Try It Out button. Its Content Security Policy blocks network connections. All project, deployment, user, login-code and token examples are synthetic or explicitly redacted. No production authenticated requests were used to generate or validate this contract.

## Supported contract

The server base is https://genzcloud.site/api. Twelve operations cover public health, CLI device start/poll, current account and revocation, project defaults/list/create, deployment list/detail, ZIP upload and GitHub deployment to an existing connected project.

Authentication for protected routes is an authorized scoped CLI-issued bearer session. Use the official CLI's browser device login, personally authorize your own request and complete any required security checks. Sessions last up to 12 hours. Non-GET hosted machine requests include the API origin; the official CLI/SDK supply it.

No dashboard-only cookie endpoints, admin APIs, billing, payments, databases, general runtime management, hosted GitHub project import, password-login routes or direct approve endpoint are included. The separate Dashboard SSE logs endpoint is not part of this scoped contract; the CLI and SDK read logs using deployment detail. Unsupported or planned capabilities are intentionally omitted.

Developer Beta deploys are limited to approved static and eligible React/Vite applications. Ownership, quotas, archive checks, rate limits, and platform security apply. A 202 response is acceptance into the queue, not proof of a live release. Values like upload limits can change; consult the current API defaults.

## Evidence and limitations

- Official [CLI v0.2.1](https://github.com/genzcloud-dev/genzcloud-cli) source and its loopback test fixtures.
- Official [JavaScript SDK v0.1.0](https://github.com/genzcloud-dev/genzcloud-sdk-js) implementation, declarations and mock tests.
- Official [Developer API documentation](https://docs.genzcloud.site/reference/api/index.html).

The JSON schemas describe the public fields exercised by those clients and docs; response objects remain extensible. Extra server fields and service-level guarantees are not asserted. Example errors are illustrative and may differ from current server messages. Actual responses and permission checks are authoritative.

Structural validation uses [API Dev Tools Swagger Parser](https://github.com/APIDevTools/swagger-parser) with external file and HTTP resolvers disabled; [Ajv](https://ajv.js.org/) validates the schema examples. The test suite checks the exact route allowlist, auth and Origin handling, schema references, safe examples, read-only explorer behavior, and actual local static HTTP entry point.

No open-source license grant is implied by publication of this source.
