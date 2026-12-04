# Database (ERD)

Hibernate creates/updates the schema automatically (`spring.jpa.hibernate.ddl-auto=update`, PostgreSQL).

```mermaid
erDiagram
    USERS {
        bigint id PK
        varchar username UK
        varchar email UK
        varchar password_hash
        varchar display_name
        timestamp created_at
    }
```

Only accounts are stored server-side. Game progress and best scores live in the player's browser.

> Databases created by the earlier card-game version may still contain unused legacy columns
> (`chips`, `rounds_played`, `rounds_won`, `rounds_lost`, and the `rooms` / `room_players` tables).
> They are no longer used and can be dropped manually.