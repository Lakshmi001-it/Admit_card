"use client";

import React, { useRef, useState } from "react";
import { AlertCircle, CheckCircle2, Download, Upload, X } from "lucide-react";
import type { ParseErrorInfo } from "@/types/admitCard";

interface UploadStatus {
  fileName: string | null;
  rowCount: number;
  sheetName: string | null;
  skippedRows: number;
  error: ParseErrorInfo | null;
}

interface FileUploadPanelProps {
  studentStatus: UploadStatus;
  scheduleStatus: UploadStatus;
  combinedNotice: string | null;
  combinedError: ParseErrorInfo | null;
  onUploadStudents: (file: File) => void;
  onUploadSchedule: (file: File) => void;
  onUploadCombined: (file: File) => void;
  onClearStudents: () => void;
  onClearSchedule: () => void;
  onDownloadStudentTemplate: () => void;
  onDownloadScheduleTemplate: () => void;
  onDownloadCombinedTemplate: () => void;
}

interface CompactUploadRowProps {
  inputId: string;
  label: string;
  hint: string;
  status: UploadStatus;
  accept: string;
  recordUnit: string;
  onFileSelected: (file: File) => void;
  onClear: () => void;
  onDownloadTemplate: () => void;
}

function CompactUploadRow({
  inputId,
  label,
  hint,
  status,
  accept,
  recordUnit,
  onFileSelected,
  onClear,
  onDownloadTemplate,
}: CompactUploadRowProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const hasData = status.rowCount > 0 && !status.error;

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) onFileSelected(file);
  };

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-zinc-800">{label}</span>
        <button
          type="button"
          onClick={onDownloadTemplate}
          className="inline-flex items-center gap-1 text-[11px] font-medium text-zinc-500 underline-offset-2 transition hover:text-zinc-900 hover:underline"
        >
          <Download className="h-3 w-3" />
          Template
        </button>
      </div>

      <div
        role="button"
        tabIndex={0}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setIsDragging(true);
        }}
        onDragLeave={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setIsDragging(false);
        }}
        onDrop={handleDrop}
        className={`flex cursor-pointer items-center justify-between gap-2 rounded-md border px-3 py-2 text-xs transition ${
          isDragging
            ? "border-zinc-900 bg-zinc-100"
            : status.error
              ? "border-red-300 bg-red-50/70"
              : hasData
                ? "border-zinc-300 bg-zinc-50"
                : "border-dashed border-zinc-300 bg-white hover:border-zinc-500 hover:bg-zinc-50"
        }`}
      >
        <input
          id={inputId}
          ref={inputRef}
          type="file"
          accept={accept}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) {
              onFileSelected(file);
              e.target.value = "";
            }
          }}
          className="hidden"
        />

        {hasData ? (
          <>
            <div className="flex min-w-0 items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-zinc-800" />
              <div className="min-w-0">
                <p className="truncate font-medium text-zinc-900">{status.fileName}</p>
                <p className="text-[11px] text-zinc-500">
                  {status.rowCount} {recordUnit}
                  {status.sheetName ? ` · ${status.sheetName}` : ""}
                  {status.skippedRows > 0 ? ` · ${status.skippedRows} skipped` : ""}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onClear();
              }}
              className="rounded p-1 text-zinc-400 transition hover:bg-zinc-200 hover:text-zinc-800"
              aria-label={`Remove ${label}`}
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </>
        ) : (
          <div className="flex w-full items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="font-medium text-zinc-700">Choose .xlsx / .csv or drop here</p>
              <p className="truncate text-[11px] text-zinc-400">{hint}</p>
            </div>
            <Upload className="h-4 w-4 shrink-0 text-zinc-400" />
          </div>
        )}
      </div>

      {status.error ? (
        <div className="rounded-md border border-red-200 bg-red-50 p-2.5 text-[11px] text-red-800">
          <div className="flex items-start gap-1.5">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-600" />
            <div className="min-w-0 space-y-0.5">
              <p className="font-semibold">{status.error.title}</p>
              <p>{status.error.message}</p>
              {status.error.expectedColumns ? (
                <p>
                  <span className="font-semibold">Expected:</span>{" "}
                  {status.error.expectedColumns.join(", ")}
                </p>
              ) : null}
              {status.error.foundColumns ? (
                <p>
                  <span className="font-semibold">Found:</span>{" "}
                  {status.error.foundColumns.join(", ")}
                </p>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default function FileUploadPanel({
  studentStatus,
  scheduleStatus,
  combinedNotice,
  combinedError,
  onUploadStudents,
  onUploadSchedule,
  onUploadCombined,
  onClearStudents,
  onClearSchedule,
  onDownloadStudentTemplate,
  onDownloadScheduleTemplate,
  onDownloadCombinedTemplate,
}: FileUploadPanelProps) {
  const combinedInputRef = useRef<HTMLInputElement>(null);
  const [isDraggingCombined, setIsDraggingCombined] = useState(false);

  return (
    <section
      className="no-print rounded-lg border border-zinc-200 bg-white p-4"
      aria-label="Excel File Uploads"
    >
      <div className="mb-3 flex items-baseline justify-between gap-2 border-b border-zinc-100 pb-2">
        <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-900">
          Data Files
        </h2>
        <span className="text-[11px] text-zinc-400">Read locally in browser</span>
      </div>

      <div className="space-y-3.5">
        <CompactUploadRow
          inputId="student-file-input"
          label="Student List"
          hint="Roll No, Student Name, Class, Section"
          status={studentStatus}
          accept=".xlsx,.xls,.csv"
          recordUnit="students"
          onFileSelected={onUploadStudents}
          onClear={onClearStudents}
          onDownloadTemplate={onDownloadStudentTemplate}
        />

        <CompactUploadRow
          inputId="schedule-file-input"
          label="Exam Schedule"
          hint="Class, Date, Subject, Time (Day auto-computed)"
          status={scheduleStatus}
          accept=".xlsx,.xls,.csv"
          recordUnit="exams"
          onFileSelected={onUploadSchedule}
          onClear={onClearSchedule}
          onDownloadTemplate={onDownloadScheduleTemplate}
        />

        {/* Combined Workbook option */}
        <div className="border-t border-zinc-100 pt-3">
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-zinc-600">
              Or one combined workbook (.xlsx)
            </span>
            <button
              type="button"
              onClick={onDownloadCombinedTemplate}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-zinc-500 underline-offset-2 transition hover:text-zinc-900 hover:underline"
            >
              <Download className="h-3 w-3" />
              Combined template
            </button>
          </div>

          <div
            role="button"
            tabIndex={0}
            onClick={() => combinedInputRef.current?.click()}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                combinedInputRef.current?.click();
              }
            }}
            onDragOver={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setIsDraggingCombined(true);
            }}
            onDragLeave={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setIsDraggingCombined(false);
            }}
            onDrop={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setIsDraggingCombined(false);
              const file = e.dataTransfer.files?.[0];
              if (file) onUploadCombined(file);
            }}
            className={`flex cursor-pointer items-center justify-between gap-2 rounded-md border px-3 py-2 text-[11px] transition ${
              isDraggingCombined
                ? "border-zinc-900 bg-zinc-100"
                : "border-zinc-200 bg-zinc-50/70 hover:border-zinc-400 hover:bg-zinc-50"
            }`}
          >
            <input
              id="combined-file-input"
              ref={combinedInputRef}
              type="file"
              accept=".xlsx,.xls"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  onUploadCombined(file);
                  e.target.value = "";
                }
              }}
              className="hidden"
            />
            <span className="text-zinc-600">
              Auto-detects <span className="font-mono text-zinc-900">Class</span> &amp;{" "}
              <span className="font-mono text-zinc-900">schedule</span> sheets
            </span>
            <Upload className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
          </div>
        </div>

        {combinedNotice ? (
          <div className="rounded-md border border-zinc-200 bg-zinc-50 px-2.5 py-2 text-[11px] leading-snug text-zinc-700">
            {combinedNotice}
          </div>
        ) : null}

        {combinedError ? (
          <div className="flex items-start gap-1.5 rounded-md border border-red-200 bg-red-50 px-2.5 py-2 text-[11px] text-red-800">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-600" />
            <div>
              <p className="font-semibold">{combinedError.title}</p>
              <p>{combinedError.message}</p>
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}
