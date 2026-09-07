# file2quiz

Turn document-based multiple-choice question banks into searchable, interactive quizzes.

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Supported files

PDF, Word, PowerPoint, Excel, OpenDocument, RTF, EPUB, CSV, Markdown, text, and JSON. Office-document conversion is powered by [`@firecrawl/anydoc`](https://github.com/firecrawl/anydoc).

The MCQ parser recognizes numbered questions, lettered or numbered options, and answer lines such as `Answer: B` or `Correct Answer: C`. JSON banks may use a top-level array or `{ "questions": [] }`, with `question`, `options`, and `answer` fields.

## Production

```bash
npm run build
npm start
```
