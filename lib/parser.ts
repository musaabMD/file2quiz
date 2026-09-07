import type { Question } from "./types";

const MAX_OPTIONS = 10;
const QUESTION_START = /^(?:q(?:uestion)?\s*)?[\[(]?(\d{1,4})[\])]?\s*(?:[.):-]|\s[-–—]\s)\s*(.+)$/i;
const OPTION = /^(?:[-+*]\s+)?[\[(]?([A-Ha-h]|\d{1,2})[\])]?\s*[.):-]\s+(.+)$/;
const ANSWER = /^(?:correct\s+)?answer\s*[:\-]\s*([A-Ha-h]|\d{1,2}|.+?)\s*$/i;
const TABLE_SEPARATOR = /^:?-{3,}:?$/;

function clean(value: string) {
  return value
    .replace(/^\s*(?:>\s*)?(?:#{1,6}\s*)?/, "")
    .replace(/\*\*|__|`/g, "")
    .replace(/<[^>]+>/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function semanticLine(value: string) {
  return clean(value).replace(/^[-+*]\s+(?=(?:q(?:uestion)?\s*)?\d)/i, "");
}

function answerIndex(raw: string | undefined, options: string[]): number | null {
  if (!raw) return null;
  const value = clean(raw);
  if (/^[A-H]$/i.test(value)) return value.toUpperCase().charCodeAt(0) - 65;
  if (/^\d+$/.test(value)) {
    const number = Number(value);
    return number > 0 ? number - 1 : number;
  }
  const exact = options.findIndex((option) => clean(option).toLowerCase() === value.toLowerCase());
  return exact >= 0 ? exact : null;
}

function makeQuestion(prompt: string, options: string[], answer: string | undefined, source: string, index: number): Question | null {
  const cleanedPrompt = clean(prompt);
  const cleanedOptions = options.map(clean).filter(Boolean);
  if (!cleanedPrompt || cleanedOptions.length < 2 || cleanedOptions.length > MAX_OPTIONS) return null;
  return {
    id: `${source}-${index}-${cleanedPrompt.slice(0, 16)}`,
    question: cleanedPrompt,
    options: cleanedOptions,
    correctIndex: answerIndex(answer, cleanedOptions),
    source,
  };
}

function parseMarkdownTable(text: string, source: string): Question[] {
  const rows = text.split("\n")
    .filter((line) => line.trim().startsWith("|") && line.trim().endsWith("|"))
    .map((line) => line.trim().slice(1, -1).split("|").map(clean));
  if (rows.length < 3) return [];

  for (let headerIndex = 0; headerIndex < rows.length - 2; headerIndex += 1) {
    const header = rows[headerIndex].map((cell) => cell.toLowerCase());
    const separator = rows[headerIndex + 1];
    if (!separator.every((cell) => TABLE_SEPARATOR.test(cell.replace(/\s/g, "")))) continue;

    const questionColumn = header.findIndex((cell) => /^(?:q(?:uestion)?|prompt|stem)(?:\s*text)?$/.test(cell));
    const answerColumn = header.findIndex((cell) => /^(?:correct\s*)?answer(?:\s*key)?$/.test(cell));
    const optionColumns = header.flatMap((cell, index) =>
      /^(?:option\s*)?[a-h1-9]$/.test(cell.replace(/[.):-]/g, "")) ? [index] : [],
    );
    if (questionColumn < 0 || optionColumns.length < 2) continue;

    return rows.slice(headerIndex + 2).flatMap((row, index) => {
      const question = makeQuestion(
        row[questionColumn] ?? "",
        optionColumns.map((column) => row[column] ?? ""),
        answerColumn >= 0 ? row[answerColumn] : undefined,
        source,
        index,
      );
      return question ? [question] : [];
    });
  }
  return [];
}

export function parseQuestions(text: string, source: string): Question[] {
  const normalized = text.replace(/\r/g, "").replace(/\u00a0/g, " ");

  // JSON question banks are common and deserve a lossless fast path.
  try {
    const data = JSON.parse(normalized);
    const rows = Array.isArray(data) ? data : data.questions;
    if (Array.isArray(rows)) {
      const parsed = rows.flatMap((row: Record<string, unknown>, index: number) => {
        const prompt = String(row.question ?? row.prompt ?? "").trim();
        const options = Array.isArray(row.options) ? row.options.map(String) : [];
        const question = makeQuestion(prompt, options, String(row.answer ?? row.correctAnswer ?? ""), source, index);
        return question ? [question] : [];
      });
      if (parsed.length) return parsed;
    }
  } catch {
    // Continue with the document parser.
  }

  const tableQuestions = parseMarkdownTable(normalized, source);
  if (tableQuestions.length) return tableQuestions;

  const questions: Question[] = [];
  let current: { prompt: string; options: string[]; labels: string[]; answer?: string } | null = null;
  let pendingPrompt = "";

  const commit = () => {
    if (!current) return;
    const question = makeQuestion(current.prompt, current.options, current.answer, source, questions.length);
    if (question) questions.push(question);
    current = null;
  };

  for (const rawLine of normalized.split("\n")) {
    const line = semanticLine(rawLine);
    if (!line || /^[-–—]{3,}$/.test(line)) continue;

    const questionMatch = line.match(QUESTION_START);
    const optionMatch = line.match(OPTION);
    const answerMatch = line.match(ANSWER);

    // A numbered line is a new question at the start of a document or after a
    // complete set of choices. With 0–1 choices it is probably a numeric option.
    if (questionMatch && (!current || current.options.length >= 2)) {
      commit();
      current = { prompt: questionMatch[2], options: [], labels: [] };
      pendingPrompt = "";
      continue;
    }

    if (answerMatch && current) {
      current.answer = answerMatch[1];
      continue;
    }

    if (optionMatch) {
      const label = optionMatch[1].toUpperCase();
      const isReset = label === "A" || label === "1";

      // Unnumbered question stems are recovered when the option sequence begins.
      if (!current && pendingPrompt) {
        current = { prompt: pendingPrompt, options: [], labels: [] };
        pendingPrompt = "";
      } else if (current && current.options.length >= 2 && isReset) {
        const nextPrompt = pendingPrompt;
        commit();
        current = nextPrompt ? { prompt: nextPrompt, options: [], labels: [] } : null;
        pendingPrompt = "";
      }

      if (current && current.options.length < MAX_OPTIONS && !current.labels.includes(label)) {
        current.labels.push(label);
        current.options.push(optionMatch[2]);
      }
      continue;
    }

    if (current && current.options.length === 0) {
      current.prompt += ` ${line}`;
    } else if (current && current.options.length >= 2) {
      // Keep likely stems ready in case the document omitted question numbers.
      pendingPrompt = line;
    } else if (!current && (/[?:]$/.test(line) || line.length >= 18)) {
      pendingPrompt = line;
    }
  }
  commit();

  return questions;
}
