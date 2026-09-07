import { NextResponse } from "next/server";
import { formatFromExtension, toMarkdownBytes } from "@firecrawl/anydoc";
import { parseQuestions } from "@/lib/parser";
import type { ExtractedFile } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 60;

const PLAIN_TEXT = new Set(["txt", "md", "markdown", "json"]);

async function extract(file: File): Promise<ExtractedFile> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
  let content: string;

  try {
    content = PLAIN_TEXT.has(extension)
      ? new TextDecoder().decode(bytes)
      : await toMarkdownBytes(bytes, formatFromExtension(extension));
  } catch (error) {
    return {
      name: file.name,
      questions: [],
      warning: error instanceof Error ? error.message : "This file could not be read.",
    };
  }

  const questions = parseQuestions(content, file.name);
  return {
    name: file.name,
    questions,
    warning: questions.length ? undefined : "No clearly formatted multiple-choice questions were found.",
  };
}

export async function POST(request: Request) {
  const formData = await request.formData();
  const files = formData.getAll("files").filter((item): item is File => item instanceof File);

  if (!files.length) {
    return NextResponse.json({ error: "Add at least one file." }, { status: 400 });
  }

  if (files.some((file) => file.size > 25 * 1024 * 1024)) {
    return NextResponse.json({ error: "Each file must be smaller than 25 MB." }, { status: 413 });
  }

  const results = await Promise.all(files.map(extract));
  return NextResponse.json({
    files: results,
    questions: results.flatMap((result) => result.questions),
  });
}
