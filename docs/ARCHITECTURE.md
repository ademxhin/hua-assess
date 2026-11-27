# Αρχιτεκτονική

```mermaid
flowchart LR
  Web[Next.js / TypeScript] -->|Bearer JWT / JSON| API[FastAPI]
  API --> DB[(PostgreSQL)]
  Import[Instructor-controlled PDF/DOCX import] --> API
  API --> Audit[Audit log]
```

Το monorepo χωρίζεται σε `apps/web` και `apps/api`. Η API είναι ο μοναδικός authority για authentication, timing, generation και grading. Το browser δεν λαμβάνει answer keys ή validation rules.

## Όρια εμπιστοσύνης

- Ο client χειρίζεται μόνο παρουσίαση και input.
- Η API εφαρμόζει RBAC σε κάθε protected endpoint.
- Οι εγκεκριμένες ερωτήσεις επιλέγονται με server-side cryptographic seed.
- Κάθε attempt αποθηκεύει immutable question/option/parameter snapshot.
- Η υποβολή κλειδώνει τη γραμμή attempt για αποτροπή διπλής βαθμολόγησης.

## ER διάγραμμα

```mermaid
erDiagram
 USER ||--o{ ENROLLMENT : has
 COURSE ||--o{ ENROLLMENT : contains
 COURSE ||--o{ ASSESSMENT : owns
 SOURCE_DOCUMENT ||--o{ QUESTION : supplies
 QUESTION ||--o{ ANSWER_OPTION : has
 ASSESSMENT ||--o{ ATTEMPT : generates
 USER ||--o{ ATTEMPT : starts
 ATTEMPT ||--o{ STUDENT_ANSWER : contains
```

