"use client";

import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronRight,
  CircleAlert,
  FileArchive,
  FileSpreadsheet,
  FileText,
  Github,
  LoaderCircle,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  UploadCloud,
  X,
  XCircle,
} from "lucide-react";
import { ChangeEvent, DragEvent, useDeferredValue, useMemo, useRef, useState } from "react";
import type { ExtractedFile, Question } from "@/lib/types";

type Screen = "upload" | "library" | "quiz" | "results";

const ACCEPT = ".pdf,.doc,.docx,.docm,.ppt,.pptx,.pptm,.xls,.xlsx,.xlsm,.xlsb,.odt,.ods,.odp,.rtf,.epub,.csv,.txt,.md,.json";

const DEMO_QUESTIONS: Question[] = [
  {
    id: "demo-1",
    question: "Which organelle is primarily responsible for producing ATP in eukaryotic cells?",
    options: ["Golgi apparatus", "Mitochondrion", "Lysosome", "Nucleus"],
    correctIndex: 1,
    source: "Cell biology review.pdf",
    category: "Biology",
  },
  {
    id: "demo-2",
    question: "What is the main function of red blood cells?",
    options: ["Fight infection", "Produce hormones", "Transport oxygen", "Form antibodies"],
    correctIndex: 2,
    source: "Cell biology review.pdf",
    category: "Biology",
  },
  {
    id: "demo-3",
    question: "Which part of the neuron receives signals from other neurons?",
    options: ["Axon", "Myelin sheath", "Dendrite", "Synaptic cleft"],
    correctIndex: 2,
    source: "Neuroscience MCQs.docx",
    category: "Neuroscience",
  },
  {
    id: "demo-4",
    question: "The movement of water across a selectively permeable membrane is called:",
    options: ["Diffusion", "Osmosis", "Filtration", "Active transport"],
    correctIndex: 1,
    source: "Cell biology review.pdf",
    category: "Biology",
  },
  {
    id: "demo-5",
    question: "Which neurotransmitter is most closely associated with reward and motivation?",
    options: ["Dopamine", "GABA", "Acetylcholine", "Glycine"],
    correctIndex: 0,
    source: "Neuroscience MCQs.docx",
    category: "Neuroscience",
  },
];

function Logo() {
  return (
    <button className="brand" onClick={() => window.location.reload()} aria-label="file2quiz home">
      <span className="brand-mark"><span>?</span><i /></span>
      <span>file<span>2</span>quiz</span>
    </button>
  );
}

function Header({ count, onLibrary }: { count: number; onLibrary: () => void }) {
  return (
    <header className="site-header">
      <Logo />
      <nav>
        {count > 0 ? <button className="nav-link" onClick={onLibrary}>Question bank <span>{count}</span></button> : null}
        <a className="github-link" href="https://github.com/musaabMD/file2quiz" target="_blank" rel="noreferrer">
          <Github size={17} /> GitHub
        </a>
      </nav>
    </header>
  );
}

function FileIcon({ name }: { name: string }) {
  const extension = name.split(".").pop()?.toLowerCase();
  if (["xls", "xlsx", "csv", "ods"].includes(extension ?? "")) return <FileSpreadsheet size={20} />;
  if (["zip", "epub"].includes(extension ?? "")) return <FileArchive size={20} />;
  return <FileText size={20} />;
}

function formatSize(bytes: number) {
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

function UploadScreen({ onExtracted }: { onExtracted: (questions: Question[], results: ExtractedFile[]) => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const addFiles = (incoming: File[]) => {
    setError("");
    setFiles((current) => {
      const existing = new Set(current.map((file) => `${file.name}-${file.size}`));
      return [...current, ...incoming.filter((file) => !existing.has(`${file.name}-${file.size}`))].slice(0, 10);
    });
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    addFiles(Array.from(event.dataTransfer.files));
  };

  const handleInput = (event: ChangeEvent<HTMLInputElement>) => {
    addFiles(Array.from(event.target.files ?? []));
    event.target.value = "";
  };

  const extract = async () => {
    if (!files.length) return;
    setLoading(true);
    setError("");
    try {
      const body = new FormData();
      files.forEach((file) => body.append("files", file));
      const response = await fetch("/api/extract", { method: "POST", body });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Extraction failed.");
      onExtracted(data.questions, data.files);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="upload-page">
      <div className="hero-copy">
        <div className="eyebrow"><Sparkles size={14} /> Study smarter, in seconds</div>
        <h1>Turn any file into<br />a <em>ready-to-use</em> quiz.</h1>
        <p>Drop in your lecture notes or question bank. We’ll find every MCQ, organize it, and make it searchable.</p>
      </div>

      <section className="upload-card">
        <div
          className={`drop-zone ${dragging ? "dragging" : ""}`}
          onDragEnter={(event) => { event.preventDefault(); setDragging(true); }}
          onDragOver={(event) => event.preventDefault()}
          onDragLeave={(event) => { if (event.currentTarget === event.target) setDragging(false); }}
          onDrop={handleDrop}
          onClick={() => inputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") inputRef.current?.click(); }}
        >
          <input ref={inputRef} type="file" accept={ACCEPT} multiple onChange={handleInput} hidden />
          <div className="upload-illustration" aria-hidden="true">
            <span className="sheet sheet-back" />
            <span className="sheet sheet-middle" />
            <span className="sheet sheet-front"><UploadCloud size={27} /></span>
          </div>
          <strong>{dragging ? "Drop your files here" : "Drop your files here"}</strong>
          <p>or <span>browse from your computer</span></p>
          <small>PDF, Word, PowerPoint, Excel, EPUB, CSV & more · Max 25 MB</small>
        </div>

        {files.length > 0 ? (
          <div className="file-queue">
            <div className="queue-title"><span>{files.length} {files.length === 1 ? "file" : "files"} ready</span><button onClick={() => inputRef.current?.click()}><Plus size={15} /> Add more</button></div>
            {files.map((file) => (
              <div className="file-row" key={`${file.name}-${file.size}`}>
                <span className="file-icon"><FileIcon name={file.name} /></span>
                <span className="file-name"><strong>{file.name}</strong><small>{formatSize(file.size)}</small></span>
                <CheckCircle2 className="ready-check" size={19} />
                <button className="remove-file" onClick={() => setFiles((items) => items.filter((item) => item !== file))} aria-label={`Remove ${file.name}`}><X size={17} /></button>
              </div>
            ))}
          </div>
        ) : null}

        {error ? <div className="error-banner"><CircleAlert size={17} /> {error}</div> : null}

        <button className="primary-button extract-button" onClick={extract} disabled={!files.length || loading}>
          {loading ? <><LoaderCircle className="spin" size={18} /> Reading your questions…</> : <>Extract my questions <ArrowRight size={18} /></>}
        </button>
        <button className="demo-link" onClick={() => onExtracted(DEMO_QUESTIONS, [{ name: "Demo question bank", questions: DEMO_QUESTIONS }])}>No file handy? <span>Try the demo</span></button>
      </section>

      <div className="trust-row">
        <span><Check size={14} /> Files are processed privately</span>
        <span><Check size={14} /> No sign-up required</span>
        <span><Check size={14} /> Your files aren’t stored</span>
      </div>
    </main>
  );
}

function LibraryScreen({ questions, results, onQuiz, onUpload }: { questions: Question[]; results: ExtractedFile[]; onQuiz: (questions: Question[]) => void; onUpload: () => void }) {
  const [query, setQuery] = useState("");
  const [source, setSource] = useState("All files");
  const deferredQuery = useDeferredValue(query);
  const sources = useMemo(() => ["All files", ...Array.from(new Set(questions.map((question) => question.source)))], [questions]);
  const filtered = useMemo(() => {
    const needle = deferredQuery.toLowerCase().trim();
    return questions.filter((question) => {
      const matchesSource = source === "All files" || question.source === source;
      const matchesQuery = !needle || question.question.toLowerCase().includes(needle) || question.options.some((option) => option.toLowerCase().includes(needle));
      return matchesSource && matchesQuery;
    });
  }, [deferredQuery, questions, source]);

  return (
    <main className="library-page">
      <div className="library-heading">
        <div>
          <button className="back-link" onClick={onUpload}><ArrowLeft size={15} /> Add another file</button>
          <h1>Your question bank</h1>
          <p><strong>{questions.length} questions</strong> extracted from {results.length} {results.length === 1 ? "file" : "files"}. Search, review, or jump into a quiz.</p>
        </div>
        <button className="primary-button" disabled={!filtered.length} onClick={() => onQuiz(filtered)}>
          Start quiz <ChevronRight size={18} />
        </button>
      </div>

      {results.some((file) => file.warning) ? (
        <div className="warning-banner"><CircleAlert size={18} /><div><strong>Some files need a quick check</strong><span>{results.filter((file) => file.warning).map((file) => `${file.name}: ${file.warning}`).join(" · ")}</span></div></div>
      ) : null}

      <div className="library-tools">
        <label className="search-box"><Search size={18} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search questions or answers…" />{query ? <button onClick={() => setQuery("")} aria-label="Clear search"><X size={16} /></button> : null}</label>
        <div className="source-tabs">
          {sources.map((item) => <button className={source === item ? "active" : ""} onClick={() => setSource(item)} key={item}>{item}</button>)}
        </div>
      </div>

      <div className="result-summary"><span>Showing {filtered.length} of {questions.length}</span><span className="answer-legend"><i /> Correct answer detected</span></div>
      <div className="question-list">
        {filtered.map((question, index) => (
          <article className="question-card" key={question.id}>
            <div className="question-number">{String(index + 1).padStart(2, "0")}</div>
            <div className="question-content">
              <div className="question-meta"><span>{question.category ?? "Multiple choice"}</span><small><FileText size={13} /> {question.source}</small></div>
              <h2>{question.question}</h2>
              <div className="options-grid">
                {question.options.map((option, optionIndex) => (
                  <div className={question.correctIndex === optionIndex ? "correct" : ""} key={`${option}-${optionIndex}`}>
                    <span>{String.fromCharCode(65 + optionIndex)}</span><p>{option}</p>{question.correctIndex === optionIndex ? <Check size={15} /> : null}
                  </div>
                ))}
              </div>
            </div>
          </article>
        ))}
        {!filtered.length ? <div className="empty-state"><Search size={24} /><strong>No matching questions</strong><p>Try a broader search or choose a different file.</p></div> : null}
      </div>
    </main>
  );
}

function QuizScreen({ questions, onFinish, onExit }: { questions: Question[]; onFinish: (answers: Record<string, number>) => void; onExit: () => void }) {
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const question = questions[current];
  const selected = answers[question.id];
  const progress = ((current + 1) / questions.length) * 100;

  const next = () => {
    if (current === questions.length - 1) onFinish(answers);
    else setCurrent((value) => value + 1);
  };

  return (
    <main className="quiz-page">
      <div className="quiz-topbar">
        <button className="back-link" onClick={onExit}><X size={16} /> Exit quiz</button>
        <span>Question <strong>{current + 1}</strong> of {questions.length}</span>
      </div>
      <div className="progress-track"><i style={{ width: `${progress}%` }} /></div>
      <section className="quiz-card">
        <div className="quiz-source"><span>{question.category ?? "Multiple choice"}</span><small><FileText size={13} /> {question.source}</small></div>
        <h1>{question.question}</h1>
        <div className="quiz-options">
          {question.options.map((option, index) => (
            <button className={selected === index ? "selected" : ""} onClick={() => setAnswers((items) => ({ ...items, [question.id]: index }))} key={`${option}-${index}`}>
              <span>{String.fromCharCode(65 + index)}</span><strong>{option}</strong><i>{selected === index ? <Check size={16} /> : null}</i>
            </button>
          ))}
        </div>
        <div className="quiz-actions">
          <button className="secondary-button" disabled={current === 0} onClick={() => setCurrent((value) => value - 1)}><ArrowLeft size={17} /> Previous</button>
          <button className="primary-button" disabled={selected === undefined} onClick={next}>{current === questions.length - 1 ? "Finish quiz" : "Next question"}<ArrowRight size={17} /></button>
        </div>
      </section>
      <div className="question-dots">{questions.map((item, index) => <button aria-label={`Go to question ${index + 1}`} onClick={() => setCurrent(index)} className={`${index === current ? "current" : ""} ${answers[item.id] !== undefined ? "answered" : ""}`} key={item.id}>{index + 1}</button>)}</div>
    </main>
  );
}

function ResultsScreen({ questions, answers, onRetry, onLibrary }: { questions: Question[]; answers: Record<string, number>; onRetry: () => void; onLibrary: () => void }) {
  const scored = questions.filter((question) => question.correctIndex !== null);
  const correct = scored.filter((question) => answers[question.id] === question.correctIndex).length;
  const percentage = scored.length ? Math.round((correct / scored.length) * 100) : 0;

  return (
    <main className="results-page">
      <section className="score-card">
        <div className="confetti-dot dot-one" /><div className="confetti-dot dot-two" /><div className="confetti-dot dot-three" />
        <span className="result-kicker">Quiz complete</span>
        <div className="score-ring" style={{ "--score": `${percentage * 3.6}deg` } as React.CSSProperties}><div><strong>{percentage}%</strong><span>{correct} of {scored.length} correct</span></div></div>
        <h1>{percentage >= 80 ? "Beautiful work!" : percentage >= 60 ? "Nice progress!" : "Keep building on it."}</h1>
        <p>{scored.length < questions.length ? `${questions.length - scored.length} unkeyed question(s) weren’t included in the score. ` : ""}Review your answers below or have another go.</p>
        <div className="result-actions"><button className="secondary-button" onClick={onLibrary}>Back to bank</button><button className="primary-button" onClick={onRetry}><RotateCcw size={17} /> Try again</button></div>
      </section>
      <section className="review-section">
        <h2>Answer review</h2>
        {questions.map((question, index) => {
          const isCorrect = question.correctIndex !== null && answers[question.id] === question.correctIndex;
          return (
            <article className="review-card" key={question.id}>
              <div className={isCorrect ? "review-status good" : "review-status bad"}>{isCorrect ? <CheckCircle2 size={20} /> : <XCircle size={20} />}</div>
              <div><small>Question {index + 1}</small><h3>{question.question}</h3><p>Your answer: <strong>{question.options[answers[question.id]] ?? "Not answered"}</strong></p>{!isCorrect && question.correctIndex !== null ? <p className="correct-answer">Correct answer: <strong>{question.options[question.correctIndex]}</strong></p> : null}{question.correctIndex === null ? <p className="unkeyed">No answer key was detected for this question.</p> : null}</div>
            </article>
          );
        })}
      </section>
    </main>
  );
}

export default function Home() {
  const [screen, setScreen] = useState<Screen>("upload");
  const [questions, setQuestions] = useState<Question[]>([]);
  const [quizQuestions, setQuizQuestions] = useState<Question[]>([]);
  const [results, setResults] = useState<ExtractedFile[]>([]);
  const [answers, setAnswers] = useState<Record<string, number>>({});

  const extracted = (items: Question[], files: ExtractedFile[]) => {
    setQuestions(items);
    setResults(files);
    setScreen("library");
  };

  const startQuiz = (items: Question[]) => {
    setQuizQuestions(items.slice(0, 20));
    setAnswers({});
    setScreen("quiz");
  };

  return (
    <div className="app-shell">
      <Header count={questions.length} onLibrary={() => setScreen("library")} />
      {screen === "upload" ? <UploadScreen onExtracted={extracted} /> : null}
      {screen === "library" ? <LibraryScreen questions={questions} results={results} onQuiz={startQuiz} onUpload={() => setScreen("upload")} /> : null}
      {screen === "quiz" ? <QuizScreen questions={quizQuestions} onExit={() => setScreen("library")} onFinish={(items) => { setAnswers(items); setScreen("results"); }} /> : null}
      {screen === "results" ? <ResultsScreen questions={quizQuestions} answers={answers} onRetry={() => startQuiz(quizQuestions)} onLibrary={() => setScreen("library")} /> : null}
    </div>
  );
}
