# API Reference

Base URL: `http://localhost:8080`. Everything except `/api/auth/**` and `/api/health` needs
`Authorization: Bearer <JWT>`. Errors are uniform JSON: `{ "status": 400, "message": "..." }`.

## Auth
| Method | Path | Body | Result |
|--------|------|------|--------|
| POST | `/api/auth/register` | `{ username, email, password (min 8), displayName }` | 201 `{ id, username, email, displayName, message }` |
| POST | `/api/auth/login` | `{ identifier (username or email), password }` | `{ id, username, email, displayName, token, tokenType, message }` |
| GET | `/api/health` | – | health check |

## Users
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/users/me` | `{ id, username, email, displayName, createdAt }` |
| PUT | `/api/users/me` | update `displayName` and `email` |
| GET | `/api/users` | all users |

The games themselves run entirely in the browser and need no API.