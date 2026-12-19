"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  FileDown,
  FileSpreadsheet,
  GraduationCap,
  Info,
  Loader2,
  Printer,
  RotateCcw,
} from "lucide-react";
import FileUploadPanel from "@/components/FileUploadPanel";
import PrintPreview from "@/components/PrintPreview";
import SettingsPanel from "@/components/SettingsPanel";
import {
  compareClassNames,
  detectCombinedWorkbook,
  groupScheduleByClass,
  parseCombinedWorkbookStrict,
  parseScheduleFile,
  parseStudentsFile,
} from "@/lib/excelParser";
import {
  buildPdfFileName,
  exportPagesToPdf,
  type PdfExportProgress,
} from "@/lib/pdfExport";
import {
  buildSampleData,
  downloadCombinedTemplate,
  downloadScheduleTemplate,
  downloadStudentsTemplate,
} from "@/lib/sampleData";
import {
  DEFAULT_SCHOOL_SETTINGS,
  type ParseErrorInfo,
  type ScheduleEntry,
  type SchoolSettings,
  type StudentRecord,
} from "@/types/admitCard";

export default function DashboardApp() {
  const [settings, setSettings] = useState<SchoolSettings>(DEFAULT_SCHOOL_SETTINGS);
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [schedule, setSchedule] = useState<ScheduleEntry[]>([]);

  const [studentMeta, setStudentMeta] = useState<{
    fileName: string | null;
    sheetName: string | null;
    skippedRows: number;
    warnings: string[];
    error: ParseErrorInfo | null;
  }>({
    fileName: null,
    sheetName: null,
    skippedRows: 0,
    warnings: [],
    error: null,
  });

  const [scheduleMeta, setScheduleMeta] = useState<{
    fileName: string | null;
    sheetName: string | null;
    skippedRows: number;
    warnings: string[];
    error: ParseErrorInfo | null;
  }>({
    fileName: null,
    sheetName: null,
    skippedRows: 0,
    warnings: [],
    error: null,
  });

  const [combinedNotice, setCombinedNotice] = useState<string | null>(null);
  const [combinedError, setCombinedError] = useState<ParseErrorInfo | null>(null);

  const [selectedClasses, setSelectedClasses] = useState<string[]>([]);
  const [selectedSections, setSelectedSections] = useState<string[]>([]);

  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [pdfProgress, setPdfProgress] = useState<PdfExportProgress | null>(null);
  const [pdfError, setPdfError] = useState<string | null>(null);

  const pageRefs = useRef<(HTMLDivElement | null)[]>([]);

  const scheduleByClass = useMemo(() => groupScheduleByClass(schedule), [schedule]);

  const availableClasses = useMemo(() => {
    const unique = new Map<string, string>();
    for (const s of students) {
      if (!unique.has(s.classKey)) {
        unique.set(s.classKey, s.className);
      }
    }
    return Array.from(unique.values()).sort(compareClassNames);
  }, [students]);

  const availableSections = useMemo(() => {
    const unique = new Set<string>();
    for (const s of students) {
      if (s.section && s.section !== "—") {
        unique.add(s.section);
      }
    }
    return Array.from(unique).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  }, [students]);

  const filteredStudents = useMemo(() => {
    return students.filter((s) => {
      const classMatch =
        selectedClasses.length === 0 || selectedClasses.includes(s.className);
      const sectionMatch =
        selectedSections.length === 0 || selectedSections.includes(s.section);
      return classMatch && sectionMatch;
    });
  }, [students, selectedClasses, selectedSections]);

  const summary = useMemo(() => {
    const studentClassMap = new Map<string, string>();
    for (const s of students) {
      if (!studentClassMap.has(s.classKey)) {
        studentClassMap.set(s.classKey, s.className);
      }
    }

    const matchedClasses: string[] = [];
    const unmatchedClasses: string[] = [];

    for (const [key, displayName] of studentClassMap) {
      if (scheduleByClass.has(key)) {
        matchedClasses.push(displayName);
      } else {
        unmatchedClasses.push(displayName);
      }
    }

    matchedClasses.sort(compareClassNames);
    unmatchedClasses.sort(compareClassNames);

    const unmatchedStudentCount =
      schedule.length > 0
        ? students.filter((s) => !scheduleByClass.has(s.classKey)).length
        : 0;

    return {
      totalStudents: students.length,
      filteredCount: filteredStudents.length,
      totalClasses: studentClassMap.size,
      matchedClasses,
      unmatchedClasses,
      unmatchedStudentCount,
      parseWarnings: [...studentMeta.warnings, ...scheduleMeta.warnings],
    };
  }, [
    students,
    filteredStudents,
    schedule.length,
    scheduleByClass,
    studentMeta.warnings,
    scheduleMeta.warnings,
  ]);

  const handleSettingsChange = (updates: Partial<SchoolSettings>) => {
    setSettings((prev) => ({ ...prev, ...updates }));
  };

  const applyCombinedResult = (
    fileName: string,
    studentsRes: Awaited<ReturnType<typeof detectCombinedWorkbook>>["students"],
    scheduleRes: Awaited<ReturnType<typeof detectCombinedWorkbook>>["schedule"]
  ) => {
    if (studentsRes) {
      if (studentsRes.error) {
        setStudents([]);
        setStudentMeta({
          fileName,
          sheetName: studentsRes.sheetName,
          skippedRows: 0,
          warnings: [],
          error: studentsRes.error,
        });
      } else {
        setStudents(studentsRes.data);
        setSelectedClasses([]);
        setSelectedSections([]);
        setStudentMeta({
          fileName,
          sheetName: studentsRes.sheetName,
          skippedRows: studentsRes.skippedRows,
          warnings: studentsRes.warnings,
          error: null,
        });
      }
    }

    if (scheduleRes) {
      if (scheduleRes.error) {
        setSchedule([]);
        setScheduleMeta({
          fileName,
          sheetName: scheduleRes.sheetName,
          skippedRows: 0,
          warnings: [],
          error: scheduleRes.error,
        });
      } else {
        setSchedule(scheduleRes.data);
        setScheduleMeta({
          fileName,
          sheetName: scheduleRes.sheetName,
          skippedRows: scheduleRes.skippedRows,
          warnings: scheduleRes.warnings,
          error: null,
        });
      }
    }

    if (studentsRes && !studentsRes.error && scheduleRes && !scheduleRes.error) {
      setCombinedNotice(
        `Loaded ${studentsRes.data.length} students (${studentsRes.sheetName}) and ${scheduleRes.data.length} exams (${scheduleRes.sheetName}) from ${fileName}.`
      );
      setCombinedError(null);
    }
  };

  const handleUploadStudents = async (file: File) => {
    setCombinedNotice(null);
    setCombinedError(null);
    setPdfError(null);

    const detected = await detectCombinedWorkbook(file);
    if (detected.isCombined && detected.students && detected.schedule) {
      if (!detected.students.error && !detected.schedule.error) {
        applyCombinedResult(file.name, detected.students, detected.schedule);
        return;
      }
    }

    const { students: res, bonusSchedule } = await parseStudentsFile(file);
    if (res.error) {
      setStudents([]);
      setStudentMeta({
        fileName: file.name,
        sheetName: res.sheetName,
        skippedRows: 0,
        warnings: [],
        error: res.error,
      });
    } else {
      setStudents(res.data);
      setSelectedClasses([]);
      setSelectedSections([]);
      setStudentMeta({
        fileName: file.name,
        sheetName: res.sheetName,
        skippedRows: res.skippedRows,
        warnings: res.warnings,
        error: null,
      });
    }

    if (bonusSchedule && schedule.length === 0) {
      setSchedule(bonusSchedule.data);
      setScheduleMeta({
        fileName: file.name,
        sheetName: bonusSchedule.sheetName,
        skippedRows: bonusSchedule.skippedRows,
        warnings: bonusSchedule.warnings,
        error: null,
      });
      setCombinedNotice(
        `Also loaded "${bonusSchedule.sheetName}" schedule (${bonusSchedule.data.length} exams) from ${file.name}.`
      );
    }
  };

  const handleUploadSchedule = async (file: File) => {
    setCombinedNotice(null);
    setCombinedError(null);
    setPdfError(null);

    const detected = await detectCombinedWorkbook(file);
    if (detected.isCombined && detected.students && detected.schedule) {
      if (!detected.students.error && !detected.schedule.error) {
        applyCombinedResult(file.name, detected.students, detected.schedule);
        return;
      }
    }

    const { schedule: res, bonusStudents } = await parseScheduleFile(file);
    if (res.error) {
      setSchedule([]);
      setScheduleMeta({
        fileName: file.name,
        sheetName: res.sheetName,
        skippedRows: 0,
        warnings: [],
        error: res.error,
      });
    } else {
      setSchedule(res.data);
      setScheduleMeta({
        fileName: file.name,
        sheetName: res.sheetName,
        skippedRows: res.skippedRows,
        warnings: res.warnings,
        error: null,
      });
    }

    if (bonusStudents && students.length === 0) {
      setStudents(bonusStudents.data);
      setSelectedClasses([]);
      setSelectedSections([]);
      setStudentMeta({
        fileName: file.name,
        sheetName: bonusStudents.sheetName,
        skippedRows: bonusStudents.skippedRows,
        warnings: bonusStudents.warnings,
        error: null,
      });
      setCombinedNotice(
        `Also loaded "${bonusStudents.sheetName}" roster (${bonusStudents.data.length} students) from ${file.name}.`
      );
    }
  };

  const handleUploadCombined = async (file: File) => {
    setCombinedNotice(null);
    setCombinedError(null);
    setPdfError(null);

    const res = await parseCombinedWorkbookStrict(file);
    if (res.error) {
      setCombinedError(res.error);
      return;
    }

    applyCombinedResult(file.name, res.students, res.schedule);
  };

  const handleClearStudents = () => {
    setStudents([]);
    setSelectedClasses([]);
    setSelectedSections([]);
    setCombinedNotice(null);
    setStudentMeta({ fileName: null, sheetName: null, skippedRows: 0, warnings: [], error: null });
  };

  const handleClearSchedule = () => {
    setSchedule([]);
    setCombinedNotice(null);
    setScheduleMeta({ fileName: null, sheetName: null, skippedRows: 0, warnings: [], error: null });
  };

  const handleLoadSampleData = () => {
    const sample = buildSampleData();
    setStudents(sample.students);
    setSchedule(sample.schedule);
    setSelectedClasses([]);
    setSelectedSections([]);
    setCombinedError(null);
    setPdfError(null);
    setCombinedNotice("Loaded sample data (6 students, Classes 1 & 2).");
    setStudentMeta({
      fileName: "Sample_Student_List.xlsx",
      sheetName: "Class",
      skippedRows: 0,
      warnings: [],
      error: null,
    });
    setScheduleMeta({
      fileName: "Sample_Exam_Schedule.xlsx",
      sheetName: "schedule",
      skippedRows: 0,
      warnings: [],
      error: null,
    });
  };

  const handleResetAll = () => {
    setStudents([]);
    setSchedule([]);
    setSelectedClasses([]);
    setSelectedSections([]);
    setSettings(DEFAULT_SCHOOL_SETTINGS);
    setCombinedNotice(null);
    setCombinedError(null);
    setPdfError(null);
    setPdfProgress(null);
    setStudentMeta({ fileName: null, sheetName: null, skippedRows: 0, warnings: [], error: null });
    setScheduleMeta({ fileName: null, sheetName: null, skippedRows: 0, warnings: [], error: null });
    pageRefs.current = [];
  };

  const handleToggleClass = (className: string) => {
    setSelectedClasses((prev) =>
      prev.includes(className) ? prev.filter((c) => c !== className) : [...prev, className]
    );
  };

  const handleToggleSection = (section: string) => {
    setSelectedSections((prev) =>
      prev.includes(section) ? prev.filter((s) => s !== section) : [...prev, section]
    );
  };

  // Update document title briefly so Chrome "Print / Save as PDF" suggests a clean filename
  const handlePrint = () => {
    if (!hasPrincipalSign) return;
    const originalTitle = document.title;
    const suggestedName = buildPdfFileName(settings.examTitle).replace(/\.pdf$/i, "");
    document.title = suggestedName;

    const restore = () => {
      document.title = originalTitle;
      window.removeEventListener("afterprint", restore);
    };
    window.addEventListener("afterprint", restore);

    window.print();
    setTimeout(restore, 1500);
  };

  const handleDownloadPdf = async () => {
    if (!hasPrincipalSign) return;
    const elements = pageRefs.current.filter((el): el is HTMLDivElement => el !== null);
    if (elements.length === 0) return;

    setIsExportingPdf(true);
    setPdfError(null);
    setPdfProgress({ currentPage: 1, totalPages: elements.length, percent: 0 });

    try {
      await exportPagesToPdf(elements, settings.examTitle, (progress) => {
        setPdfProgress(progress);
      });
    } catch (err) {
      setPdfError(
        err instanceof Error
          ? `PDF export failed: ${err.message}`
          : "PDF export failed. Try Print / Save as PDF instead."
      );
    } finally {
      setIsExportingPdf(false);
      setTimeout(() => setPdfProgress(null), 1000);
    }
  };

  const hasCards = filteredStudents.length > 0;
  const hasPrincipalSign = Boolean(settings.principalSignDataUrl);
  const canExport = hasCards && hasPrincipalSign && !isExportingPdf;
  const hasAnyData =
    students.length > 0 ||
    schedule.length > 0 ||
    Boolean(settings.logoDataUrl) ||
    Boolean(settings.principalSignDataUrl) ||
    Boolean(settings.classTeacherSignDataUrl);

  return (
    <div className="flex min-h-screen flex-col bg-[#eef2f7]">
      {/* 1. Top Institutional Utility Bar */}
      <div className="no-print bg-[#0d2b57] text-[11px] text-blue-100">
        <div className="mx-auto flex max-w-[1480px] flex-wrap items-center justify-between gap-2 px-4 py-1.5 sm:px-6">
          <div className="flex items-center gap-2 truncate">
            <span className="font-semibold text-white">Digital solutions for Schools</span>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={downloadCombinedTemplate}
              className="hidden items-center gap-1 transition hover:text-[#fbd38d] sm:inline-flex"
            >
              <FileSpreadsheet className="h-3 w-3" />
              Download Sample Workbook
            </button>
            <span className="hidden text-blue-300 sm:inline">|</span>
            <span className="font-medium text-[#fbd38d]">
              {settings.examTitle || "ADMIT CARD"}
            </span>
          </div>
        </div>
      </div>

      {/* 2. Official White Masthead Banner */}
      <header className="no-print border-b border-[#cbd5e1] bg-white">
        <div className="mx-auto flex max-w-[1480px] flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3.5">
            {settings.logoDataUrl ? (
              <img
                src={settings.logoDataUrl}
                alt="School Crest"
                className="h-14 w-14 shrink-0 rounded border border-[#e2e8f0] bg-white object-contain p-1 sm:h-16 sm:w-16"
              />
            ) : (
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded border-2 border-[#134074] bg-[#f8fafc] text-[#134074] sm:h-16 sm:w-16">
                <GraduationCap className="h-8 w-8" />
              </div>
            )}

            <div className="min-w-0">
              <h1 className="font-masthead text-xl font-bold uppercase tracking-wide leading-tight text-[#0d2b57] sm:text-2xl">
                ADMIT CARD PORTAL
              </h1>
              <p className="truncate text-[11px] font-medium text-[#475569] sm:text-xs">
                Bulk Printable Examination Admit Card System
              </p>
            </div>
          </div>

          <div className="hidden items-center gap-2 rounded border border-[#cbd5e1] bg-[#f8fafc] px-3 py-1.5 text-right md:block">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#134074]">
              Active Session
            </div>
            <div className="text-xs font-bold text-[#0d2b57]">
              {settings.examTitle || "ADMIT CARD"}
            </div>
          </div>
        </div>
      </header>

      {/* 3. Signature Navy Navigation & Action Bar with Saffron Accent */}
      <nav
        className="no-print sticky top-0 z-30 border-b-[3px] border-[#e67e22] bg-[#134074] shadow-md"
        aria-label="Portal Navigation and Actions"
      >
        <div className="mx-auto flex max-w-[1480px] flex-wrap items-center justify-between gap-2 px-4 py-2 sm:px-6">
          <div className="flex flex-wrap items-center gap-1 sm:gap-2">
            {!hasCards ? (
              <button
                type="button"
                onClick={handleLoadSampleData}
                className="rounded px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-white/10"
              >
                Load Sample Data
              </button>
            ) : null}

            {hasAnyData ? (
              <button
                type="button"
                onClick={handleResetAll}
                className="inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-semibold text-blue-100 transition hover:bg-white/10 hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset All
              </button>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={!canExport}
              onClick={handlePrint}
              title={
                hasCards && !hasPrincipalSign
                  ? "Upload Principal Signature to enable printing"
                  : undefined
              }
              className="inline-flex items-center gap-1.5 rounded border border-white/60 bg-white/10 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-white hover:text-[#134074] disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Printer className="h-3.5 w-3.5" />
              Print / Save PDF
            </button>

            <button
              type="button"
              disabled={!canExport}
              onClick={handleDownloadPdf}
              title={
                hasCards && !hasPrincipalSign
                  ? "Upload Principal Signature to enable PDF download"
                  : undefined
              }
              className="inline-flex items-center gap-1.5 rounded bg-[#e67e22] px-3.5 py-1.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#cf6d17] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isExportingPdf ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Exporting {pdfProgress?.percent ?? 0}%
                </>
              ) : (
                <>
                  <FileDown className="h-3.5 w-3.5" />
                  Download PDF
                </>
              )}
            </button>
          </div>
        </div>

        {/* Export Progress Bar */}
        {isExportingPdf && pdfProgress ? (
          <div className="border-t border-white/15 bg-[#0d2b57] px-4 py-1.5 sm:px-6">
            <div className="mx-auto flex max-w-[1480px] items-center gap-3 text-[11px] text-blue-100">
              <span>
                Rendering sheet {pdfProgress.currentPage} of {pdfProgress.totalPages}...
              </span>
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/20">
                <div
                  className="h-full bg-[#f59e0b] transition-all duration-150"
                  style={{ width: `${pdfProgress.percent}%` }}
                />
              </div>
              <span className="w-8 text-right font-bold text-white">{pdfProgress.percent}%</span>
            </div>
          </div>
        ) : null}
      </nav>

      {/* 4. NTA-style Notice / Status Strip */}
      <div className="no-print border-b border-[#cbd5e1] bg-[#fff8ed]">
        <div className="mx-auto flex max-w-[1480px] flex-wrap items-center gap-2.5 px-4 py-2 text-xs sm:px-6">
          <span className="inline-flex shrink-0 items-center gap-1 rounded bg-[#c2410c] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
            <Info className="h-3 w-3" />
            Status
          </span>

          {students.length === 0 && schedule.length === 0 ? (
            <span className="font-medium text-[#7c2d12]">
              Upload Student List &amp; Exam Schedule (.xlsx / .csv) or a combined workbook to generate print-ready A4 admit cards.
            </span>
          ) : (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[#0f172a]">
              <span>
                <strong>Students Loaded:</strong> {summary.totalStudents}
                {filteredStudents.length !== students.length ? (
                  <span className="ml-1 text-[#1d4ed8]">
                    ({summary.filteredCount} selected)
                  </span>
                ) : null}
              </span>
              <span className="text-[#cbd5e1]">|</span>
              <span>
                <strong>Classes Matched:</strong> {summary.matchedClasses.length} /{" "}
                {summary.totalClasses}
                {summary.matchedClasses.length > 0 ? (
                  <span className="ml-1 text-[#475569]">
                    ({summary.matchedClasses.join(", ")})
                  </span>
                ) : null}
              </span>

              {summary.unmatchedClasses.length > 0 && schedule.length > 0 ? (
                <span className="inline-flex items-center gap-1 font-semibold text-[#b45309]">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  Missing schedule for Class {summary.unmatchedClasses.join(", ")} (
                  {summary.unmatchedStudentCount} student
                  {summary.unmatchedStudentCount === 1 ? "" : "s"})
                </span>
              ) : null}

              {students.length > 0 && schedule.length === 0 ? (
                <span className="font-semibold text-[#b45309]">
                  Upload Exam Schedule to populate timetables.
                </span>
              ) : null}

              {hasCards && !hasPrincipalSign ? (
                <span className="inline-flex items-center gap-1 font-semibold text-[#b91c1c]">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  Principal Signature required to Print / Download PDF.
                </span>
              ) : null}
            </div>
          )}

          {summary.parseWarnings.length > 0 ? (
            <div className="w-full border-t border-amber-200/80 pt-1 text-[11px] text-[#92400e]">
              <strong>Notes:</strong> {summary.parseWarnings.slice(0, 3).join(" · ")}
              {summary.parseWarnings.length > 3
                ? ` (+${summary.parseWarnings.length - 3} more)`
                : ""}
            </div>
          ) : null}
        </div>
      </div>

      {/* 5. Main Institutional Two-Column Workspace */}
      <main className="mx-auto w-full max-w-[1480px] flex-1 px-4 py-5 sm:px-6 print:m-0 print:max-w-none print:p-0">
        {pdfError ? (
          <div className="no-print mb-4 flex items-center gap-2 rounded border border-red-200 bg-red-50 px-3.5 py-2 text-xs text-red-900">
            <AlertTriangle className="h-4 w-4 shrink-0 text-red-600" />
            <span>{pdfError}</span>
          </div>
        ) : null}

        <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[360px_1fr] print:block">
          {/* Left Control Rail */}
          <div className="no-print space-y-4">
            <FileUploadPanel
              studentStatus={{
                fileName: studentMeta.fileName,
                rowCount: students.length,
                sheetName: studentMeta.sheetName,
                skippedRows: studentMeta.skippedRows,
                error: studentMeta.error,
              }}
              scheduleStatus={{
                fileName: scheduleMeta.fileName,
                rowCount: schedule.length,
                sheetName: scheduleMeta.sheetName,
                skippedRows: scheduleMeta.skippedRows,
                error: scheduleMeta.error,
              }}
              combinedNotice={combinedNotice}
              combinedError={combinedError}
              onUploadStudents={handleUploadStudents}
              onUploadSchedule={handleUploadSchedule}
              onUploadCombined={handleUploadCombined}
              onClearStudents={handleClearStudents}
              onClearSchedule={handleClearSchedule}
              onDownloadStudentTemplate={downloadStudentsTemplate}
              onDownloadScheduleTemplate={downloadScheduleTemplate}
              onDownloadCombinedTemplate={downloadCombinedTemplate}
            />

            <SettingsPanel
              settings={settings}
              onChange={handleSettingsChange}
              availableClasses={availableClasses}
              availableSections={availableSections}
              selectedClasses={selectedClasses}
              selectedSections={selectedSections}
              onToggleClass={handleToggleClass}
              onSelectAllClasses={() => setSelectedClasses([])}
              onToggleSection={handleToggleSection}
              onSelectAllSections={() => setSelectedSections([])}
              highlightPrincipalSignError={hasCards && !hasPrincipalSign}
            />
          </div>

          {/* Right Live A4 Preview Panel */}
          <div className="min-w-0">
            <PrintPreview
              students={filteredStudents}
              scheduleByClass={scheduleByClass}
              settings={settings}
              pageRefs={pageRefs}
              onLoadSample={handleLoadSampleData}
            />
          </div>
        </div>
      </main>

      {/* 6. Official Institutional Footer */}
      <footer className="no-print mt-4 border-t-[3px] border-[#e67e22] bg-[#0d2b57] text-blue-100">
        <div className="mx-auto max-w-[1480px] px-4 py-3 text-center text-xs font-medium text-blue-100 sm:px-6">
          All rights reserved to LK
        </div>
      </footer>
    </div>
  );
}
