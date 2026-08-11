"use client";

import { useId, useState } from "react";
import type { DocumentType } from "@/lib/types";

const MIN_CHARS = 50;
const MAX_CHARS = 8000;

export interface DocumentFormValues {
  documentType: DocumentType;
  text: string;
  jobDescription: string;
}

interface DocumentFormProps {
  onSubmit: (values: DocumentFormValues) => void;
  isSubmitting: boolean;
}

export function DocumentForm({ onSubmit, isSubmitting }: DocumentFormProps) {
  const [documentType, setDocumentType] = useState<DocumentType>("resume");
  const [text, setText] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [showJobField, setShowJobField] = useState(false);
  const [touched, setTouched] = useState(false);

  const textId = useId();
  const jobId = useId();
  const helpId = useId();

  const trimmedLength = text.trim().length;
  const tooShort = trimmedLength > 0 && trimmedLength < MIN_CHARS;
  const isValid = trimmedLength >= MIN_CHARS && text.length <= MAX_CHARS;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setTouched(true);
    if (!isValid || isSubmitting) return;
    onSubmit({ documentType, text: text.trim(), jobDescription: jobDescription.trim() });
  }

  return (
    <form onSubmit={handleSubmit} noValidate aria-labelledby="draft-heading">
      <h2 id="draft-heading" className="font-display text-2xl text-ink mb-1">
        The draft
      </h2>
      <p className="text-graphite text-sm mb-5">Paste the whole thing. Nothing is stored after your session.</p>

      {/* Document type: real tabs, keyboard-operable */}
      <div role="tablist" aria-label="Document type" className="flex gap-2 mb-4">
        {(
          [
            { value: "resume", label: "Résumé" },
            { value: "cover_letter", label: "Cover letter" },
          ] as const
        ).map((opt) => {
          const selected = documentType === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setDocumentType(opt.value)}
              className={`px-4 py-2 text-sm font-medium rounded-t-sm border-b-2 transition-colors cursor-pointer ${
                selected
                  ? "border-redline text-ink bg-paper-raised"
                  : "border-transparent text-graphite hover:text-ink"
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      <div className="ruled-margin rounded-sm border border-line-strong bg-paper-raised">
        <label htmlFor={textId} className="sr-only">
          Paste your {documentType === "resume" ? "résumé" : "cover letter"} text
        </label>
        <textarea
          id={textId}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onBlur={() => setTouched(true)}
          aria-describedby={helpId}
          aria-invalid={touched && !isValid}
          maxLength={MAX_CHARS}
          rows={14}
          placeholder={
            documentType === "resume"
              ? "Paste your résumé text here — start with your most recent role..."
              : "Paste your cover letter text here..."
          }
          className="w-full resize-y bg-transparent px-4 py-2 leading-[32px] text-ink placeholder:text-graphite/60 focus:outline-none font-body text-[15px]"
        />
      </div>

      <div id={helpId} className="flex justify-between mt-1.5 text-xs font-utility text-graphite">
        <span>
          {touched && tooShort ? (
            <span className="text-redline">Add a bit more — at least {MIN_CHARS} characters.</span>
          ) : (
            "Minimum 50 characters"
          )}
        </span>
        <span aria-hidden="true">
          {text.length.toLocaleString()} / {MAX_CHARS.toLocaleString()}
        </span>
      </div>

      <div className="mt-5">
        <button
          type="button"
          onClick={() => setShowJobField((s) => !s)}
          aria-expanded={showJobField}
          aria-controls={jobId}
          className="text-sm font-medium text-ink-soft hover:text-ink cursor-pointer inline-flex items-center gap-1.5"
        >
          <span aria-hidden="true" className={`inline-block transition-transform ${showJobField ? "rotate-90" : ""}`}>
            ▸
          </span>
          Target it to a job description (optional)
        </button>
        {showJobField && (
          <div id={jobId} className="mt-3">
            <label htmlFor={jobId + "-input"} className="sr-only">
              Job description
            </label>
            <textarea
              id={jobId + "-input"}
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              maxLength={4000}
              rows={5}
              placeholder="Paste the job posting to get ATS keyword matching..."
              className="w-full rounded-sm border border-line-strong bg-paper-raised px-4 py-3 text-ink placeholder:text-graphite/60 focus:outline-none text-[15px]"
            />
          </div>
        )}
      </div>

      <button
        type="submit"
        disabled={isSubmitting}
        className="mt-6 w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-sm bg-ink px-6 py-3 font-display text-lg text-paper hover:bg-ink-soft disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
      >
        {isSubmitting ? "Marking it up…" : "Mark it up →"}
      </button>
    </form>
  );
}
