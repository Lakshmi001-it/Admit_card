"use client";

import React from "react";
import { FileSpreadsheet, Scissors } from "lucide-react";
import AdmitCard from "@/components/AdmitCard";
import type { ScheduleEntry, SchoolSettings, StudentRecord } from "@/types/admitCard";

interface PrintPreviewProps {
  students: StudentRecord[];
  scheduleByClass: Map<string, ScheduleEntry[]>;
  settings: SchoolSettings;
  pageRefs: React.MutableRefObject<(HTMLDivElement | null)[]>;
  onLoadSample?: () => void;
}

export default function PrintPreview({
  students,
  scheduleByClass,
  settings,
  pageRefs,
  onLoadSample,
}: PrintPreviewProps) {
  const perPage = settings.cardsPerPage;

  // Chunk students strictly into pages of 2 or 3 cards
  const pages: StudentRecord[][] = [];
  for (let i = 0; i < students.length; i += perPage) {
    pages.push(students.slice(i, i + perPage));
  }

  if (pageRefs.current.length > pages.length) {
    pageRefs.current.length = pages.length;
  }

  if (students.length === 0) {
    return (
      <div className="no-print flex min-h-[460px] flex-col items-center justify-center rounded-lg border border-dashed border-zinc-300 bg-white px-6 py-16 text-center">
        <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-md border border-zinc-200 bg-zinc-50 text-zinc-500">
          <FileSpreadsheet className="h-5 w-5" />
        </div>
        <h3 className="text-sm font-semibold text-zinc-900">
          A4 Print Preview
        </h3>
        <p className="mt-1 max-w-sm text-xs leading-relaxed text-zinc-500">
          Upload a Student List and Exam Schedule (or a combined workbook with{" "}
          <span className="font-mono text-zinc-700">Class</span> and{" "}
          <span className="font-mono text-zinc-700">schedule</span> sheets) on the left to preview
          your admit cards here.
        </p>
        {onLoadSample ? (
          <button
            type="button"
            onClick={onLoadSample}
            className="mt-4 rounded-md border border-zinc-300 bg-zinc-50 px-3.5 py-1.5 text-xs font-medium text-zinc-800 transition hover:bg-zinc-100"
          >
            Preview with sample data
          </button>
        ) : null}
      </div>
    );
  }

  return (
    <div className="print-container">
      {/* Preview metadata bar */}
      <div className="no-print mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-600">
        <span>
          <strong className="text-zinc-900">{students.length}</strong> card
          {students.length === 1 ? "" : "s"} &middot;{" "}
          <strong className="text-zinc-900">{pages.length}</strong> A4 page
          {pages.length === 1 ? "" : "s"} ({perPage} per page)
        </span>
        <span className="inline-flex items-center gap-1.5 text-zinc-500">
          <Scissors className="h-3.5 w-3.5" />
          Dashed line marks cut guide
        </span>
      </div>

      {/* Preview desk */}
      <div className="desk-scroll overflow-x-auto pb-6 print:overflow-visible print:pb-0">
        <div className="flex flex-col items-center gap-6 print:block print:gap-0">
          {pages.map((pageStudents, pageIdx) => {
            const isLastPage = pageIdx === pages.length - 1;

            return (
              <div
                key={`page-${pageIdx}`}
                className={`print-sheet flex flex-col items-center print:block ${
                  isLastPage ? "print-sheet-last" : "print-sheet-break"
                }`}
              >
                <div className="no-print mb-1.5 w-full max-w-[210mm] text-[11px] font-medium text-zinc-500">
                  Sheet {pageIdx + 1} of {pages.length} &middot; A4 Portrait
                </div>

                <div
                  ref={(el) => {
                    pageRefs.current[pageIdx] = el;
                  }}
                  data-pdf-page-index={pageIdx}
                  className="a4-page border border-zinc-300 shadow-[0_2px_12px_rgba(0,0,0,0.08)] print:border-none print:shadow-none"
                >
                  {pageStudents.map((student, cardIdx) => {
                    const classSchedule = scheduleByClass.get(student.classKey) ?? [];
                    const isLastOnPage = cardIdx === pageStudents.length - 1;

                    return (
                      <React.Fragment key={student.id}>
                        <AdmitCard
                          student={student}
                          schedule={classSchedule}
                          settings={settings}
                        />

                        {!isLastOnPage ? (
                          <div
                            aria-hidden="true"
                            className="cut-guide"
                            style={{ height: perPage === 3 ? "4mm" : "7mm" }}
                          >
                            <div className="cut-guide-line" />
                          </div>
                        ) : null}
                      </React.Fragment>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
