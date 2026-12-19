"use client";

import React, { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, FileSpreadsheet, Printer, Scissors } from "lucide-react";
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
  const [currentPage, setCurrentPage] = useState(0);

  // Chunk students strictly into pages of 2 or 3 cards
  const pages: StudentRecord[][] = [];
  for (let i = 0; i < students.length; i += perPage) {
    pages.push(students.slice(i, i + perPage));
  }

  const totalPages = pages.length;
  const safePage = totalPages === 0 ? 0 : Math.min(currentPage, totalPages - 1);

  useEffect(() => {
    if (totalPages === 0 && currentPage !== 0) {
      setCurrentPage(0);
    } else if (totalPages > 0 && currentPage > totalPages - 1) {
      setCurrentPage(totalPages - 1);
    }
  }, [totalPages, currentPage]);

  // Allow Left/Right arrow keyboard navigation when not typing in an input
  useEffect(() => {
    if (totalPages <= 1) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

      if (e.key === "ArrowLeft") {
        setCurrentPage((prev) => Math.max(0, prev - 1));
      } else if (e.key === "ArrowRight") {
        setCurrentPage((prev) => Math.min(totalPages - 1, prev + 1));
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [totalPages]);

  if (pageRefs.current.length > pages.length) {
    pageRefs.current.length = pages.length;
  }

  const goPrev = () => setCurrentPage((prev) => Math.max(0, prev - 1));
  const goNext = () => setCurrentPage((prev) => Math.min(totalPages - 1, prev + 1));

  return (
    <div className="print-container overflow-hidden rounded border border-[#cbd5e1] bg-white shadow-sm print:overflow-visible print:rounded-none print:border-none print:shadow-none">
      {/* Institutional Preview Panel Header */}
      <div className="no-print flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#e67e22] bg-[#134074] px-4 py-2 text-white">
        <div className="flex items-center gap-2">
          <Printer className="h-4 w-4 text-[#fbd38d]" />
          <h2 className="text-[12px] font-bold uppercase tracking-wider">
            Admit Card Preview &middot; A4 Portrait
          </h2>
        </div>

        {students.length > 0 ? (
          <div className="flex flex-wrap items-center gap-3 text-[11px] text-blue-100">
            <span>
              <strong className="text-white">{students.length}</strong> card
              {students.length === 1 ? "" : "s"} &middot;{" "}
              <strong className="text-white">{totalPages}</strong> sheet
              {totalPages === 1 ? "" : "s"} ({perPage}/page)
            </span>
            <span className="hidden items-center gap-1 sm:inline-flex">
              <Scissors className="h-3 w-3 text-[#fbd38d]" />
              Dashed line = cut guide
            </span>
          </div>
        ) : (
          <span className="text-[11px] text-blue-100">Ready for upload</span>
        )}
      </div>

      {/* Preview Body */}
      {students.length === 0 ? (
        <div className="no-print flex min-h-[480px] flex-col items-center justify-center bg-[#f8fafc] px-6 py-16 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded border border-[#cbd5e1] bg-white text-[#134074] shadow-sm">
            <FileSpreadsheet className="h-6 w-6" />
          </div>
          <h3 className="text-sm font-bold text-[#0f2f5f]">
            No Admit Cards Generated Yet
          </h3>
          <p className="mt-1.5 max-w-md text-xs leading-relaxed text-slate-600">
            Upload your <strong>Student List</strong> and <strong>Exam Schedule</strong>{" "}
            (.xlsx / .csv) — or a combined workbook with{" "}
            <span className="font-mono font-semibold text-[#0f2f5f]">Class</span> and{" "}
            <span className="font-mono font-semibold text-[#0f2f5f]">schedule</span> sheets —
            to preview printable A4 admit cards here.
          </p>
          {onLoadSample ? (
            <button
              type="button"
              onClick={onLoadSample}
              className="mt-5 rounded border border-[#134074] bg-[#134074] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#0d2b57]"
            >
              Load Sample Data
            </button>
          ) : null}
        </div>
      ) : (
        <div className="bg-[#dce3ec] print:bg-white">
          {/* Pager Toolbar */}
          <div className="no-print flex flex-wrap items-center justify-between gap-2 border-b border-[#c1cddc] bg-[#edf2f7] px-4 py-2">
            <button
              type="button"
              onClick={goPrev}
              disabled={safePage === 0}
              className="inline-flex items-center gap-1 rounded border border-[#9fb0c4] bg-white px-2.5 py-1 text-xs font-bold text-[#0f2f5f] transition hover:border-[#134074] hover:bg-[#134074] hover:text-white disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-[#9fb0c4] disabled:hover:bg-white disabled:hover:text-[#0f2f5f]"
              aria-label="Previous sheet"
            >
              <ChevronLeft className="h-4 w-4" />
              Previous
            </button>

            <div className="flex items-center gap-2 text-xs font-bold text-[#0d2b57]">
              <span>
                Sheet {safePage + 1} of {totalPages}
              </span>
              <span className="hidden text-[11px] font-medium text-slate-500 sm:inline">
                (A4 Portrait &middot; 210 &times; 297 mm)
              </span>
            </div>

            <button
              type="button"
              onClick={goNext}
              disabled={safePage >= totalPages - 1}
              className="inline-flex items-center gap-1 rounded border border-[#9fb0c4] bg-white px-2.5 py-1 text-xs font-bold text-[#0f2f5f] transition hover:border-[#134074] hover:bg-[#134074] hover:text-white disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-[#9fb0c4] disabled:hover:bg-white disabled:hover:text-[#0f2f5f]"
              aria-label="Next sheet"
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {/* Sheet Stage with Left/Right Side Arrow Navigation */}
          <div className="desk-scroll relative overflow-x-auto px-3 py-5 sm:px-5 print:overflow-visible print:p-0">
            <div className="flex items-center justify-center gap-3 print:block">
              {/* Side Previous Arrow (desktop) */}
              {totalPages > 1 ? (
                <button
                  type="button"
                  onClick={goPrev}
                  disabled={safePage === 0}
                  aria-label="Previous sheet"
                  title="Previous sheet (Left Arrow)"
                  className="no-print hidden h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#9fb0c4] bg-white text-[#134074] shadow transition hover:border-[#134074] hover:bg-[#134074] hover:text-white disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-white disabled:hover:text-[#134074] sm:flex"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
              ) : null}

              {/* All sheets stay mounted for Print & PDF export; inactive sheets sit off-screen */}
              <div className="flex flex-col items-center print:block">
                {pages.map((pageStudents, pageIdx) => {
                  const isLastPage = pageIdx === pages.length - 1;
                  const isActive = pageIdx === safePage;

                  return (
                    <div
                      key={`page-${pageIdx}`}
                      className={`print-sheet flex flex-col items-center print:block ${
                        isLastPage ? "print-sheet-last" : "print-sheet-break"
                      } ${isActive ? "" : "preview-sheet-offscreen"}`}
                    >
                      <div
                        ref={(el) => {
                          pageRefs.current[pageIdx] = el;
                        }}
                        data-pdf-page-index={pageIdx}
                        className="a4-page border border-[#94a3b8] shadow-[0_3px_14px_rgba(15,47,95,0.16)] print:border-none print:shadow-none"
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

              {/* Side Next Arrow (desktop) */}
              {totalPages > 1 ? (
                <button
                  type="button"
                  onClick={goNext}
                  disabled={safePage >= totalPages - 1}
                  aria-label="Next sheet"
                  title="Next sheet (Right Arrow)"
                  className="no-print hidden h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#9fb0c4] bg-white text-[#134074] shadow transition hover:border-[#134074] hover:bg-[#134074] hover:text-white disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-white disabled:hover:text-[#134074] sm:flex"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              ) : null}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
