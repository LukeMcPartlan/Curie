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
      "images": [
        { "file": "alg1/2023-06/q07-graph.png", "alt": "Graph of a parabola opening up, vertex (0, −9)", "slot": "stem" }
      ],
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
| `images` | Optional graphs/tables/diagrams. `file` is a path under `data/question-images/`; `alt` describes the image for screen readers; `slot` is `"stem"` (shown under the question text) or `1`–`4` (shown on that answer choice). |

### Images, graphs, and tables
- **Graph answer choices** (e.g. "Which graph represents…"): leave the choice text `""` and add an image with
  `"slot": 1` … `4`. Choices that are pictures are laid out 2×2, like the printed exam.
- **Tables**: prefer a Markdown table in the stem (sharper, readable by screen readers):
  `| x | 1 | 2 |` / `|---|---|---|` / `| y | 3 | 5 |`. Use an image only for complex tables.
- PNG, JPEG, WebP, or GIF up to 2 MB. SVG is not accepted. Images are stored in the database, so nothing extra
  is needed on the host.
- If a question in the file lists `images`, re-importing replaces that question's images. If it lists none,
  images added in the admin editor are kept.
- Images can also be added, described, or removed in **Admin → Question bank** without editing files.

`demo-algebra-1.json` contains 45 **original** items written for testing.
They are labelled as not being from a Regents exam. Delete the file and re-seed
once real items are imported.
