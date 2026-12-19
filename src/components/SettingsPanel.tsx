"use client";

import React, { useRef } from "react";
import { ImagePlus, LayoutGrid, SlidersHorizontal, Trash2, Upload } from "lucide-react";
import { SAMPLE_DEFAULT_INSTRUCTIONS, type SchoolSettings } from "@/types/admitCard";

interface SettingsPanelProps {
  settings: SchoolSettings;
  onChange: (updates: Partial<SchoolSettings>) => void;
  availableClasses: string[];
  availableSections: string[];
  selectedClasses: string[];
  selectedSections: string[];
  onToggleClass: (className: string) => void;
  onSelectAllClasses: () => void;
  onToggleSection: (section: string) => void;
  onSelectAllSections: () => void;
  highlightPrincipalSignError?: boolean;
}

function readImageAsDataUrl(
  file: File,
  onLoaded: (dataUrl: string, fileName: string) => void
): void {
  const reader = new FileReader();
  reader.onload = () => {
    if (typeof reader.result !== "string") return;
    const dataUrl = reader.result;

    // Convert SVG data URLs to a crisp PNG data URL preserving aspect ratio so html2canvas renders them reliably
    if (file.type === "image/svg+xml" || file.name.toLowerCase().endsWith(".svg")) {
      const img = new Image();
      img.onload = () => {
        const maxDim = 480;
        const natW = img.naturalWidth || 300;
        const natH = img.naturalHeight || 100;
        const scale = maxDim / Math.max(natW, natH);
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(natW * scale));
        canvas.height = Math.max(1, Math.round(natH * scale));
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          onLoaded(canvas.toDataURL("image/png"), file.name);
        } else {
          onLoaded(dataUrl, file.name);
        }
      };
      img.onerror = () => {
        onLoaded(dataUrl, file.name);
      };
      img.src = dataUrl;
    } else {
      onLoaded(dataUrl, file.name);
    }
  };
  reader.readAsDataURL(file);
}

interface ImageUploadFieldProps {
  inputId: string;
  label: string;
  required?: boolean;
  emptyButtonText: string;
  helperText?: string;
  errorText?: string | null;
  dataUrl: string | null;
  fileName: string | null;
  previewAlt: string;
  previewWide?: boolean;
  onSelect: (dataUrl: string, fileName: string) => void;
  onRemove: () => void;
}

function ImageUploadField({
  inputId,
  label,
  required,
  emptyButtonText,
  helperText,
  errorText,
  dataUrl,
  fileName,
  previewAlt,
  previewWide,
  onSelect,
  onRemove,
}: ImageUploadFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith("image/")) return;
    readImageAsDataUrl(file, onSelect);
    e.target.value = "";
  };

  return (
    <div>
      <div className="mb-1 flex items-center justify-between gap-2">
        <label htmlFor={inputId} className="text-xs font-semibold text-[#0f2f5f]">
          {label}
          {required ? (
            <span className="ml-1 font-bold text-[#c2410c]" aria-label="Required">
              *
            </span>
          ) : (
            <span className="ml-1 text-[10px] font-medium text-slate-400">(Optional)</span>
          )}
        </label>
        {required && !dataUrl ? (
          <span className="rounded bg-[#fff1f2] px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#b91c1c]">
            Required
          </span>
        ) : null}
      </div>

      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept="image/*"
        onChange={handleChange}
        className="hidden"
      />

      {dataUrl ? (
        <div className="flex items-center justify-between gap-2 rounded border border-[#cbd5e1] bg-[#f8fafc] px-2.5 py-1.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <img
              src={dataUrl}
              alt={previewAlt}
              className={`${
                previewWide ? "h-8 w-16" : "h-9 w-9"
              } shrink-0 rounded border border-slate-200 bg-white object-contain p-0.5`}
            />
            <span className="truncate text-xs font-medium text-slate-800">
              {fileName ?? "Uploaded image"}
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-0.5">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="rounded p-1.5 text-[#134074] transition hover:bg-white"
              title={`Replace ${label}`}
            >
              <Upload className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onRemove}
              className="rounded p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-700"
              title={`Remove ${label}`}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className={`flex w-full items-center justify-center gap-2 rounded border border-dashed px-3 py-2 text-xs font-semibold transition ${
            errorText
              ? "border-[#dc2626] bg-[#fef2f2] text-[#991b1b] hover:bg-[#fee2e2]"
              : "border-[#9fb0c4] bg-[#f8fafc] text-[#1e3a5f] hover:border-[#134074] hover:bg-[#eff6ff]"
          }`}
        >
          <ImagePlus className={`h-3.5 w-3.5 ${errorText ? "text-[#dc2626]" : "text-[#134074]"}`} />
          {emptyButtonText}
        </button>
      )}

      {errorText ? (
        <p className="mt-1 text-[11px] font-medium text-[#b91c1c]">{errorText}</p>
      ) : helperText ? (
        <p className="mt-1 text-[11px] text-slate-500">{helperText}</p>
      ) : null}
    </div>
  );
}

export default function SettingsPanel({
  settings,
  onChange,
  availableClasses,
  availableSections,
  selectedClasses,
  selectedSections,
  onToggleClass,
  onSelectAllClasses,
  onToggleSection,
  onSelectAllSections,
  highlightPrincipalSignError,
}: SettingsPanelProps) {
  const allClassesSelected = selectedClasses.length === 0;
  const allSectionsSelected = selectedSections.length === 0;

  return (
    <div className="no-print space-y-4">
      {/* Header & Branding */}
      <section className="overflow-hidden rounded border border-[#cbd5e1] bg-white shadow-sm">
        <div className="flex items-center gap-2 border-b-2 border-[#e67e22] bg-[#134074] px-3.5 py-2 text-white">
          <SlidersHorizontal className="h-4 w-4 text-[#fbd38d]" />
          <h2 className="text-[12px] font-bold uppercase tracking-wider">
            2. Header &amp; Branding
          </h2>
        </div>

        <div className="space-y-2.5 p-3.5">
          <div>
            <label htmlFor="school-name" className="mb-1 block text-xs font-semibold text-[#0f2f5f]">
              School Name
            </label>
            <input
              id="school-name"
              type="text"
              value={settings.schoolName}
              onChange={(e) => onChange({ schoolName: e.target.value })}
              className="w-full rounded border border-[#cbd5e1] bg-white px-2.5 py-1.5 text-sm text-slate-900 focus:border-[#134074] focus:outline-none focus:ring-1 focus:ring-[#134074] sm:text-xs"
              placeholder="School Name"
            />
          </div>

          <div>
            <label
              htmlFor="affiliation-line"
              className="mb-1 block text-xs font-semibold text-[#0f2f5f]"
            >
              Affiliation Line
            </label>
            <input
              id="affiliation-line"
              type="text"
              value={settings.affiliationLine}
              onChange={(e) => onChange({ affiliationLine: e.target.value })}
              className="w-full rounded border border-[#cbd5e1] bg-white px-2.5 py-1.5 text-sm text-slate-900 focus:border-[#134074] focus:outline-none focus:ring-1 focus:ring-[#134074] sm:text-xs"
              placeholder="Affiliated to CBSE, New Delhi..."
            />
          </div>

          <div>
            <label
              htmlFor="campus-address"
              className="mb-1 block text-xs font-semibold text-[#0f2f5f]"
            >
              Campus / Address
            </label>
            <input
              id="campus-address"
              type="text"
              value={settings.campusAddress}
              onChange={(e) => onChange({ campusAddress: e.target.value })}
              className="w-full rounded border border-[#cbd5e1] bg-white px-2.5 py-1.5 text-sm text-slate-900 focus:border-[#134074] focus:outline-none focus:ring-1 focus:ring-[#134074] sm:text-xs"
              placeholder="Campus address"
            />
          </div>

          <div>
            <label htmlFor="exam-title" className="mb-1 block text-xs font-semibold text-[#0f2f5f]">
              Exam Title
            </label>
            <input
              id="exam-title"
              type="text"
              value={settings.examTitle}
              onChange={(e) => onChange({ examTitle: e.target.value })}
              className="w-full rounded border border-[#cbd5e1] bg-white px-2.5 py-1.5 text-sm font-semibold text-[#0f2f5f] focus:border-[#134074] focus:outline-none focus:ring-1 focus:ring-[#134074] sm:text-xs"
              placeholder="ADMIT CARD - FA 1"
            />
          </div>

          {/* School Crest Logo */}
          <ImageUploadField
            inputId="logo-file-input"
            label="School Crest / Logo"
            emptyButtonText="Upload School Logo (PNG / JPG / SVG)"
            dataUrl={settings.logoDataUrl}
            fileName={settings.logoFileName}
            previewAlt="Uploaded school logo preview"
            onSelect={(dataUrl, fileName) =>
              onChange({ logoDataUrl: dataUrl, logoFileName: fileName })
            }
            onRemove={() => onChange({ logoDataUrl: null, logoFileName: null })}
          />

          {/* Signatures */}
          <div className="space-y-2.5 border-t border-[#e2e8f0] pt-2.5">
            <ImageUploadField
              inputId="principal-sign-input"
              label="Principal Signature"
              required
              previewWide
              emptyButtonText="Upload Principal Sign (PNG / JPG / SVG)"
              errorText={
                highlightPrincipalSignError && !settings.principalSignDataUrl
                  ? "Required before printing or downloading PDF."
                  : null
              }
              helperText="Use a clear scan or photo on a white background."
              dataUrl={settings.principalSignDataUrl}
              fileName={settings.principalSignFileName}
              previewAlt="Uploaded principal signature preview"
              onSelect={(dataUrl, fileName) =>
                onChange({
                  principalSignDataUrl: dataUrl,
                  principalSignFileName: fileName,
                })
              }
              onRemove={() =>
                onChange({
                  principalSignDataUrl: null,
                  principalSignFileName: null,
                })
              }
            />

            <ImageUploadField
              inputId="teacher-sign-input"
              label="Class Teacher Signature"
              previewWide
              emptyButtonText="Upload Class Teacher Sign (PNG / JPG / SVG)"
              helperText="Leave blank to sign manually after printing."
              dataUrl={settings.classTeacherSignDataUrl}
              fileName={settings.classTeacherSignFileName}
              previewAlt="Uploaded class teacher signature preview"
              onSelect={(dataUrl, fileName) =>
                onChange({
                  classTeacherSignDataUrl: dataUrl,
                  classTeacherSignFileName: fileName,
                })
              }
              onRemove={() =>
                onChange({
                  classTeacherSignDataUrl: null,
                  classTeacherSignFileName: null,
                })
              }
            />
          </div>

          {/* Instructions */}
          <div className="border-t border-[#e2e8f0] pt-2.5">
            <div className="mb-1 flex items-center justify-between">
              <label htmlFor="instructions" className="text-xs font-semibold text-[#0f2f5f]">
                Instructions (Optional)
              </label>
              <button
                type="button"
                onClick={() =>
                  onChange({
                    instructions: settings.instructions.trim()
                      ? ""
                      : SAMPLE_DEFAULT_INSTRUCTIONS,
                  })
                }
                className="text-[11px] font-semibold text-[#1d4ed8] underline-offset-2 hover:text-[#b45309] hover:underline"
              >
                {settings.instructions.trim() ? "Clear" : "Insert default"}
              </button>
            </div>
            <textarea
              id="instructions"
              rows={3}
              value={settings.instructions}
              onChange={(e) => onChange({ instructions: e.target.value })}
              className="w-full rounded border border-[#cbd5e1] bg-white px-2.5 py-1.5 text-sm text-slate-900 focus:border-[#134074] focus:outline-none focus:ring-1 focus:ring-[#134074] sm:text-xs"
              placeholder="One line per instruction (hidden if blank)..."
            />
            <p className="mt-1 text-[11px] text-slate-500">
              Up to {settings.cardsPerPage === 3 ? "4" : "6"} lines shown on {settings.cardsPerPage} cards/page.
            </p>
          </div>
        </div>
      </section>

      {/* Layout & Filters */}
      <section className="overflow-hidden rounded border border-[#cbd5e1] bg-white shadow-sm">
        <div className="flex items-center gap-2 border-b-2 border-[#e67e22] bg-[#134074] px-3.5 py-2 text-white">
          <LayoutGrid className="h-4 w-4 text-[#fbd38d]" />
          <h2 className="text-[12px] font-bold uppercase tracking-wider">
            3. Page Layout &amp; Filters
          </h2>
        </div>

        <div className="space-y-3.5 p-3.5">
          {/* Cards per A4 Page */}
          <div>
            <span className="mb-1.5 block text-xs font-semibold text-[#0f2f5f]">
              Cards per A4 Page
            </span>
            <div className="grid grid-cols-2 gap-1.5 rounded border border-[#cbd5e1] bg-[#f1f5f9] p-1">
              <button
                type="button"
                onClick={() => onChange({ cardsPerPage: 2 })}
                className={`rounded px-2.5 py-1.5 text-xs font-bold transition ${
                  settings.cardsPerPage === 2
                    ? "bg-[#134074] text-white shadow-sm"
                    : "text-[#334155] hover:bg-white"
                }`}
              >
                2 per page
              </button>
              <button
                type="button"
                onClick={() => onChange({ cardsPerPage: 3 })}
                className={`rounded px-2.5 py-1.5 text-xs font-bold transition ${
                  settings.cardsPerPage === 3
                    ? "bg-[#134074] text-white shadow-sm"
                    : "text-[#334155] hover:bg-white"
                }`}
              >
                3 per page
              </button>
            </div>
          </div>

          {/* Photo Box Toggle */}
          <label
            htmlFor="toggle-photo-box"
            className="flex cursor-pointer items-center justify-between gap-3 rounded border border-[#cbd5e1] bg-[#f8fafc] px-3 py-2"
          >
            <div>
              <span className="block text-xs font-semibold text-[#0f2f5f]">
                Passport photo box
              </span>
              <span className="block text-[11px] text-slate-500">
                Top-right &ldquo;Affix Passport Size Photo&rdquo;
              </span>
            </div>
            <input
              id="toggle-photo-box"
              type="checkbox"
              checked={settings.showPhotoBox}
              onChange={(e) => onChange({ showPhotoBox: e.target.checked })}
              className="h-4 w-4 rounded border-slate-300 text-[#134074] accent-[#134074] focus:ring-[#134074]"
            />
          </label>

          {/* Class Filter */}
          {availableClasses.length > 0 ? (
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-xs font-semibold text-[#0f2f5f]">Filter by Class</span>
                {!allClassesSelected ? (
                  <button
                    type="button"
                    onClick={onSelectAllClasses}
                    className="text-[11px] font-semibold text-[#1d4ed8] underline-offset-2 hover:text-[#b45309] hover:underline"
                  >
                    Show All
                  </button>
                ) : null}
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={onSelectAllClasses}
                  className={`rounded border px-2.5 py-1 text-xs font-bold transition ${
                    allClassesSelected
                      ? "border-[#134074] bg-[#134074] text-white"
                      : "border-[#cbd5e1] bg-white text-[#334155] hover:border-[#134074]"
                  }`}
                >
                  All
                </button>
                {availableClasses.map((cls) => {
                  const active = selectedClasses.includes(cls);
                  return (
                    <button
                      key={cls}
                      type="button"
                      onClick={() => onToggleClass(cls)}
                      className={`rounded border px-2.5 py-1 text-xs font-bold transition ${
                        active
                          ? "border-[#134074] bg-[#134074] text-white"
                          : "border-[#cbd5e1] bg-white text-[#334155] hover:border-[#134074]"
                      }`}
                    >
                      {cls}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}

          {/* Section Filter */}
          {availableSections.length > 1 ? (
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-xs font-semibold text-[#0f2f5f]">Filter by Section</span>
                {!allSectionsSelected ? (
                  <button
                    type="button"
                    onClick={onSelectAllSections}
                    className="text-[11px] font-semibold text-[#1d4ed8] underline-offset-2 hover:text-[#b45309] hover:underline"
                  >
                    Show All
                  </button>
                ) : null}
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={onSelectAllSections}
                  className={`rounded border px-2.5 py-1 text-xs font-bold transition ${
                    allSectionsSelected
                      ? "border-[#134074] bg-[#134074] text-white"
                      : "border-[#cbd5e1] bg-white text-[#334155] hover:border-[#134074]"
                  }`}
                >
                  All
                </button>
                {availableSections.map((sec) => {
                  const active = selectedSections.includes(sec);
                  return (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => onToggleSection(sec)}
                      className={`rounded border px-2.5 py-1 text-xs font-bold uppercase transition ${
                        active
                          ? "border-[#134074] bg-[#134074] text-white"
                          : "border-[#cbd5e1] bg-white text-[#334155] hover:border-[#134074]"
                      }`}
                    >
                      {sec}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}
        </div>
      </section>
    </div>
  );
}
