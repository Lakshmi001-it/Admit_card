"use client";

import React, { useMemo, useRef, useState } from "react";
import { AlertTriangle, FileDown, Loader2, Printer, RotateCcw } from "lucide-react";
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

  // Update document title briefly so Chrome "Print / Save as PDF" uses a clean filename
  const handlePrint = () => {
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
  const hasAnyData =
    students.length > 0 || schedule.length > 0 || Boolean(settings.logoDataUrl);

  return (
    <div className="min-h-screen bg-[#f3f2ee]">
      {/* Minimal Top Toolbar */}
      <header className="no-print sticky top-0 z-30 border-b border-zinc-200 bg-white">
        <div className="mx-auto flex max-w-[1520px] flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          <div className="flex items-baseline gap-2.5">
            <h1 className="text-sm font-bold tracking-tight text-zinc-900 sm:text-base">
              Admit Card Generator
            </h1>
            <span className="hidden text-xs text-zinc-400 sm:inline">
              Browser-only &middot; No data stored
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!hasCards ? (
              <button
                type="button"
                onClick={handleLoadSampleData}
                className="rounded-md border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-medium text-zinc-700 transition hover:bg-zinc-100"
              >
                Load sample
              </button>
            ) : null}

            {hasAnyData ? (
              <button
                type="button"
                onClick={handleResetAll}
                className="inline-flex items-center gap-1.5 rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-700"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </button>
            ) : null}

            <button
              type="button"
              disabled={!hasCards || isExportingPdf}
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-900 transition hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Printer className="h-3.5 w-3.5" />
              Print / Save PDF
            </button>

            <button
              type="button"
              disabled={!hasCards || isExportingPdf}
              onClick={handleDownloadPdf}
              className="inline-flex items-center gap-1.5 rounded-md bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-45"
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
          <div className="border-t border-zinc-100 bg-zinc-50 px-4 py-1.5 sm:px-6">
            <div className="mx-auto flex max-w-[1520px] items-center gap-3 text-[11px] text-zinc-700">
              <span>
                Rendering sheet {pdfProgress.currentPage} of {pdfProgress.totalPages}
              </span>
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-zinc-200">
                <div
                  className="h-full bg-zinc-900 transition-all duration-150"
                  style={{ width: `${pdfProgress.percent}%` }}
                />
              </div>
              <span className="w-8 text-right font-medium">{pdfProgress.percent}%</span>
            </div>
          </div>
        ) : null}
      </header>

      {/* Workspace: Left Control Rail + Right Live A4 Preview */}
      <main className="mx-auto max-w-[1520px] px-4 py-5 sm:px-6 print:m-0 print:max-w-none print:p-0">
        {pdfError ? (
          <div className="no-print mb-4 flex items-center gap-2 rounded-md border border-red-200 bg-red-50 px-3.5 py-2 text-xs text-red-800">
            <AlertTriangle className="h-4 w-4 shrink-0 text-red-600" />
            <span>{pdfError}</span>
          </div>
        ) : null}

        <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[360px_1fr] print:block">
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
            />
          </div>

          {/* Right Live Preview Canvas */}
          <div className="min-w-0 space-y-4 print:space-y-0">
            {/* Compact Status Summary Strip */}
            {(students.length > 0 || schedule.length > 0) ? (
              <div className="no-print flex flex-wrap items-center gap-x-5 gap-y-2 rounded-lg border border-zinc-200 bg-white px-4 py-2.5 text-xs">
                <div>
                  <span className="text-zinc-500">Students:</span>{" "}
                  <strong className="text-zinc-900">{summary.totalStudents}</strong>
                  {filteredStudents.length !== students.length ? (
                    <span className="ml-1 text-zinc-500">
                      ({summary.filteredCount} shown)
                    </span>
                  ) : null}
                </div>

                <div className="h-3.5 w-px bg-zinc-200" />

                <div>
                  <span className="text-zinc-500">Classes matched:</span>{" "}
                  <strong className="text-zinc-900">
                    {summary.matchedClasses.length} / {summary.totalClasses}
                  </strong>
                  {summary.matchedClasses.length > 0 ? (
                    <span className="ml-1 text-zinc-500">
                      ({summary.matchedClasses.join(", ")})
                    </span>
                  ) : null}
                </div>

                {summary.unmatchedClasses.length > 0 && schedule.length > 0 ? (
                  <div className="flex items-center gap-1.5 rounded border border-amber-200 bg-amber-50 px-2.5 py-1 text-amber-900">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                    <span>
                      Missing schedule for Class{" "}
                      <strong>{summary.unmatchedClasses.join(", ")}</strong> (
                      {summary.unmatchedStudentCount} student
                      {summary.unmatchedStudentCount === 1 ? "" : "s"})
                    </span>
                  </div>
                ) : null}

                {students.length > 0 && schedule.length === 0 ? (
                  <span className="text-amber-800">
                    Upload an Exam Schedule to fill timetables.
                  </span>
                ) : null}

                {summary.parseWarnings.length > 0 ? (
                  <div className="w-full border-t border-zinc-100 pt-2 text-[11px] text-amber-800">
                    <strong>Notes:</strong>{" "}
                    {summary.parseWarnings.slice(0, 3).join(" · ")}
                    {summary.parseWarnings.length > 3
                      ? ` (+${summary.parseWarnings.length - 3} more)`
                      : ""}
                  </div>
                ) : null}
              </div>
            ) : null}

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

      <footer className="no-print border-t border-zinc-200/80 py-3 text-center text-xs text-zinc-500">
        &copy; {new Date().getFullYear()} LK. All rights reserved.
      </footer>
    </div>
  );
}
