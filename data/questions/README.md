# Question bank files

Each JSON file holds questions for one course. Every `*.json` file in this folder
is loaded by `npm run db:seed`; load individual files with
`npm run import:questions -- path/to/file.json`. Imports are idempotent: a
question is matched by (course, exam, administration, number) and updated in place.

```json
{
  "course": "regents-algebra-1",
  "questions": [
    {
      "topic": "factoring-polynomials",
      "stem": "Which expression is equivalent to $x^2 - 9$?",
      "choices": ["$(x-3)^2$", "$(x+3)(x-3)$", "$(x-9)(x+1)$", "$(x+9)(x-1)$"],
      "answer": 2,
      "source": "REGENTS",
      "exam": "Regents Examination in Algebra I",
      "administration": "June 2023",
      "number": 7,
      "url": "https://www.nysedregents.org/algebraone/",
      "image": "/questions/alg1-2023-06-q07.png",
      "explanation": "Difference of squares: $a^2 - b^2 = (a+b)(a-b)$."
    }
  ]
}
```

| Field | Notes |
|---|---|
| `course` | Course slug (see `prisma/catalog.ts`) |
| `topic` | Topic slug: the topic name lowercased, `&` → `and`, non-letters → `-` |
| `stem`, `choices` | Markdown with LaTeX in `$...$`. Exactly 4 choices. |
| `answer` | **1-based**, matching the (1)–(4) numbering on Regents answer keys |
| `source` | `REGENTS`, `AP_RELEASED`, or `ORIGINAL` |
| `exam`, `administration`, `number` | The citation shown under every question |
| `image` | Optional; put files in `public/questions/` for graphs/diagrams |

`demo-algebra-1.json` contains 45 **original** items written for testing.
They are labelled as not being from a Regents exam. Delete the file and re-seed
once real items are imported.
