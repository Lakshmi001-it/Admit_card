"use client";

import React, { useRef } from "react";
import { ImagePlus, Trash2, Upload } from "lucide-react";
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
}: SettingsPanelProps) {
  const logoInputRef = useRef<HTMLInputElement>(null);

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith("image/")) return;

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") return;
      const dataUrl = reader.result;

      // Convert SVG data URLs to a crisp PNG data URL so html2canvas renders them reliably in PDFs
      if (file.type === "image/svg+xml" || file.name.toLowerCase().endsWith(".svg")) {
        const img = new Image();
        img.onload = () => {
          const size = 400;
          const canvas = document.createElement("canvas");
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext("2d");
          if (ctx) {
            const natW = img.naturalWidth || size;
            const natH = img.naturalHeight || size;
            const scale = Math.min(size / natW, size / natH);
            const drawW = natW * scale;
            const drawH = natH * scale;
            ctx.drawImage(img, (size - drawW) / 2, (size - drawH) / 2, drawW, drawH);
            onChange({
              logoDataUrl: canvas.toDataURL("image/png"),
              logoFileName: file.name,
            });
          } else {
            onChange({ logoDataUrl: dataUrl, logoFileName: file.name });
          }
        };
        img.onerror = () => {
          onChange({ logoDataUrl: dataUrl, logoFileName: file.name });
        };
        img.src = dataUrl;
      } else {
        onChange({
          logoDataUrl: dataUrl,
          logoFileName: file.name,
        });
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const allClassesSelected = selectedClasses.length === 0;
  const allSectionsSelected = selectedSections.length === 0;

  return (
    <div className="no-print space-y-4">
      {/* Header & Branding */}
      <section className="rounded-lg border border-zinc-200 bg-white p-4">
        <div className="mb-3 border-b border-zinc-100 pb-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-900">
            Header &amp; Branding
          </h2>
        </div>

        <div className="space-y-2.5">
          <div>
            <label htmlFor="school-name" className="mb-1 block text-xs font-medium text-zinc-700">
              School Name
            </label>
            <input
              id="school-name"
              type="text"
              value={settings.schoolName}
              onChange={(e) => onChange({ schoolName: e.target.value })}
              className="w-full rounded-md border border-zinc-300 px-2.5 py-1.5 text-xs text-zinc-900 focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900"
              placeholder="School Name"
            />
          </div>

          <div>
            <label
              htmlFor="affiliation-line"
              className="mb-1 block text-xs font-medium text-zinc-700"
            >
              Affiliation Line
            </label>
            <input
              id="affiliation-line"
              type="text"
              value={settings.affiliationLine}
              onChange={(e) => onChange({ affiliationLine: e.target.value })}
              className="w-full rounded-md border border-zinc-300 px-2.5 py-1.5 text-xs text-zinc-900 focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900"
              placeholder="Affiliated to CBSE, New Delhi..."
            />
          </div>

          <div>
            <label
              htmlFor="campus-address"
              className="mb-1 block text-xs font-medium text-zinc-700"
            >
              Campus / Address
            </label>
            <input
              id="campus-address"
              type="text"
              value={settings.campusAddress}
              onChange={(e) => onChange({ campusAddress: e.target.value })}
              className="w-full rounded-md border border-zinc-300 px-2.5 py-1.5 text-xs text-zinc-900 focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900"
              placeholder="Campus address"
            />
          </div>

          <div>
            <label htmlFor="exam-title" className="mb-1 block text-xs font-medium text-zinc-700">
              Exam Title
            </label>
            <input
              id="exam-title"
              type="text"
              value={settings.examTitle}
              onChange={(e) => onChange({ examTitle: e.target.value })}
              className="w-full rounded-md border border-zinc-300 px-2.5 py-1.5 text-xs text-zinc-900 focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900"
              placeholder="ADMIT CARD - FA 1"
            />
          </div>

          {/* School Crest Logo */}
          <div>
            <span className="mb-1 block text-xs font-medium text-zinc-700">
              School Crest / Logo
            </span>
            <input
              ref={logoInputRef}
              id="logo-file-input"
              type="file"
              accept="image/*"
              onChange={handleLogoUpload}
              className="hidden"
            />
            {settings.logoDataUrl ? (
              <div className="flex items-center justify-between gap-2 rounded-md border border-zinc-200 bg-zinc-50 px-2.5 py-1.5">
                <div className="flex min-w-0 items-center gap-2.5">
                  <img
                    src={settings.logoDataUrl}
                    alt="Uploaded school logo preview"
                    className="h-9 w-9 rounded border border-zinc-200 bg-white object-contain p-0.5"
                  />
                  <span className="truncate text-xs font-medium text-zinc-800">
                    {settings.logoFileName ?? "School Logo"}
                  </span>
                </div>
                <div className="flex shrink-0 items-center gap-0.5">
                  <button
                    type="button"
                    onClick={() => logoInputRef.current?.click()}
                    className="rounded p-1.5 text-zinc-500 transition hover:bg-white hover:text-zinc-900"
                    title="Replace logo"
                  >
                    <Upload className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onChange({ logoDataUrl: null, logoFileName: null })}
                    className="rounded p-1.5 text-zinc-400 transition hover:bg-red-50 hover:text-red-700"
                    title="Remove logo"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => logoInputRef.current?.click()}
                className="flex w-full items-center justify-center gap-2 rounded-md border border-dashed border-zinc-300 bg-white px-3 py-2 text-xs font-medium text-zinc-600 transition hover:border-zinc-500 hover:bg-zinc-50"
              >
                <ImagePlus className="h-3.5 w-3.5 text-zinc-500" />
                Upload logo (PNG / JPG / SVG)
              </button>
            )}
          </div>

          {/* Instructions */}
          <div>
            <div className="mb-1 flex items-center justify-between">
              <label htmlFor="instructions" className="text-xs font-medium text-zinc-700">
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
                className="text-[11px] font-medium text-zinc-500 underline-offset-2 hover:text-zinc-900 hover:underline"
              >
                {settings.instructions.trim() ? "Clear" : "Insert default"}
              </button>
            </div>
            <textarea
              id="instructions"
              rows={2}
              value={settings.instructions}
              onChange={(e) => onChange({ instructions: e.target.value })}
              className="w-full rounded-md border border-zinc-300 px-2.5 py-1.5 text-xs text-zinc-900 focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900"
              placeholder="One line per instruction (hidden if blank)..."
            />
          </div>
        </div>
      </section>

      {/* Layout & Filters */}
      <section className="rounded-lg border border-zinc-200 bg-white p-4">
        <div className="mb-3 border-b border-zinc-100 pb-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-900">
            Layout &amp; Filters
          </h2>
        </div>

        <div className="space-y-3.5">
          {/* Cards per A4 Page */}
          <div>
            <span className="mb-1.5 block text-xs font-medium text-zinc-700">
              Cards per A4 Page
            </span>
            <div className="grid grid-cols-2 rounded-md border border-zinc-200 bg-zinc-100 p-0.5">
              <button
                type="button"
                onClick={() => onChange({ cardsPerPage: 2 })}
                className={`rounded-[5px] px-2.5 py-1.5 text-xs font-medium transition ${
                  settings.cardsPerPage === 2
                    ? "bg-white text-zinc-900 shadow-sm"
                    : "text-zinc-600 hover:text-zinc-900"
                }`}
              >
                2 per page
              </button>
              <button
                type="button"
                onClick={() => onChange({ cardsPerPage: 3 })}
                className={`rounded-[5px] px-2.5 py-1.5 text-xs font-medium transition ${
                  settings.cardsPerPage === 3
                    ? "bg-white text-zinc-900 shadow-sm"
                    : "text-zinc-600 hover:text-zinc-900"
                }`}
              >
                3 per page
              </button>
            </div>
          </div>

          {/* Photo Box Toggle */}
          <label
            htmlFor="toggle-photo-box"
            className="flex cursor-pointer items-center justify-between gap-3 rounded-md border border-zinc-200 bg-zinc-50/70 px-3 py-2"
          >
            <div>
              <span className="block text-xs font-medium text-zinc-800">
                Passport photo box
              </span>
              <span className="block text-[11px] text-zinc-500">
                Top-right &ldquo;Affix Passport Size Photo&rdquo;
              </span>
            </div>
            <input
              id="toggle-photo-box"
              type="checkbox"
              checked={settings.showPhotoBox}
              onChange={(e) => onChange({ showPhotoBox: e.target.checked })}
              className="h-4 w-4 rounded border-zinc-300 text-zinc-900 accent-zinc-900 focus:ring-zinc-900"
            />
          </label>

          {/* Class Filter */}
          {availableClasses.length > 0 ? (
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-xs font-medium text-zinc-700">Class</span>
                {!allClassesSelected ? (
                  <button
                    type="button"
                    onClick={onSelectAllClasses}
                    className="text-[11px] font-medium text-zinc-500 underline-offset-2 hover:text-zinc-900 hover:underline"
                  >
                    Reset
                  </button>
                ) : null}
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={onSelectAllClasses}
                  className={`rounded border px-2.5 py-1 text-xs font-medium transition ${
                    allClassesSelected
                      ? "border-zinc-900 bg-zinc-900 text-white"
                      : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50"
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
                      className={`rounded border px-2.5 py-1 text-xs font-medium transition ${
                        active
                          ? "border-zinc-900 bg-zinc-900 text-white"
                          : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50"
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
                <span className="text-xs font-medium text-zinc-700">Section</span>
                {!allSectionsSelected ? (
                  <button
                    type="button"
                    onClick={onSelectAllSections}
                    className="text-[11px] font-medium text-zinc-500 underline-offset-2 hover:text-zinc-900 hover:underline"
                  >
                    Reset
                  </button>
                ) : null}
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={onSelectAllSections}
                  className={`rounded border px-2.5 py-1 text-xs font-medium transition ${
                    allSectionsSelected
                      ? "border-zinc-900 bg-zinc-900 text-white"
                      : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50"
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
                      className={`rounded border px-2.5 py-1 text-xs font-medium uppercase transition ${
                        active
                          ? "border-zinc-900 bg-zinc-900 text-white"
                          : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50"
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
