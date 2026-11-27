# Security model

- Argon2 password hashing, signed expiring JWTs και role checks.
- Answer keys δεν περιλαμβάνονται στα student snapshots.
- Row lock και status check στην τελική υποβολή.
- Structured validation και περιορισμένο upload size/type.
- Audit records για approval, publication και submission.
- Secrets μόνο μέσω environment variables.

Πριν από production απαιτούνται reverse-proxy TLS, refresh-token/session rotation, rate limiting, malware scanning uploads, CSRF review ανά deployment mode, database least privilege και external penetration test.

