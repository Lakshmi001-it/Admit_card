"use client";

import React from "react";
import type { ScheduleEntry, SchoolSettings, StudentRecord } from "@/types/admitCard";

interface AdmitCardProps {
  student: StudentRecord;
  schedule: ScheduleEntry[];
  settings: SchoolSettings;
}

function formatSectionDisplay(section: string): string {
  const trimmed = section.trim();
  if (trimmed.length > 0 && trimmed.length <= 2) {
    return trimmed.toUpperCase();
  }
  return trimmed;
}

export default function AdmitCard({ student, schedule, settings }: AdmitCardProps) {
  const isCompact = settings.cardsPerPage === 3;
  const instructionLines = settings.instructions
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  // Safe heights with baked-in A4 padding (7mm top/bottom, 8mm left/right inside 210mm x 297mm):
  // 3 cards: 7 + 88 + 7 + 88 + 7 + 88 + 7 = 292mm (5mm safety margin inside A4)
  // 2 cards: 7 + 135 + 9 + 135 + 7 = 293mm (4mm safety margin inside A4)
  const cardHeight = isCompact ? "88mm" : "135mm";
  const maxVisibleRows = isCompact ? 8 : 11;
  const visibleSchedule = schedule.slice(0, maxVisibleRows);
  // Never compress the header or timetable just because instructions are added (up to 4 lines fill the gap above signatures)
  const isDenseSchedule = isCompact && visibleSchedule.length >= 7;
  const isUltraDense = isCompact && visibleSchedule.length >= 8;

  // Logo sized to fill the full height of the header title block cleanly
  const logoSize = isCompact ? "54px" : "82px";
  const headerSideCol = settings.logoDataUrl ? (isCompact ? "58px" : "88px") : "0px";

  const cellPadY = isCompact ? (isUltraDense ? "1px" : isDenseSchedule ? "1.5px" : "2px") : "5px";
  const tableFontSize = isCompact ? (isDenseSchedule ? "8.2px" : "8.6px") : "11px";

  return (
    <div
      className="admit-card-wrapper w-full"
      style={{
        height: cardHeight,
        boxSizing: "border-box",
        backgroundColor: "#ffffff",
        color: "#000000",
        fontFamily: 'Arial, Helvetica, "Liberation Sans", sans-serif',
      }}
    >
      <div
        className="flex h-full flex-col justify-between"
        style={{
          border: "1.5px solid #000000",
          backgroundColor: "#ffffff",
          boxSizing: "border-box",
        }}
      >
        {/* Top Block: Header + Student Details + Timetable + Optional Instructions */}
        <div>
          {/* Card Header */}
          <div
            style={{
              borderBottom: "1px solid #000000",
              padding: isCompact ? "3px 8px" : "6px 12px",
              backgroundColor: "#ffffff",
            }}
          >
            <div
              style={{
                display: "grid",
                gridTemplateColumns: settings.logoDataUrl
                  ? `${headerSideCol} 1fr ${headerSideCol}`
                  : "1fr",
                alignItems: "center",
                columnGap: settings.logoDataUrl ? (isCompact ? "6px" : "10px") : "0px",
              }}
            >
              {/* Left: School Crest Logo sized to fit title block */}
              {settings.logoDataUrl ? (
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "flex-start",
                    height: logoSize,
                  }}
                >
                  <img
                    src={settings.logoDataUrl}
                    alt="School Crest"
                    style={{
                      width: logoSize,
                      height: logoSize,
                      objectFit: "contain",
                      display: "block",
                    }}
                  />
                </div>
              ) : null}

              {/* Center: School Identity & Exam Title */}
              <div style={{ textAlign: "center" }}>
                <div
                  style={{
                    fontSize: isCompact ? "13.5px" : "17.5px",
                    fontWeight: 700,
                    letterSpacing: "0.02em",
                    lineHeight: 1.15,
                    textTransform: "uppercase",
                    color: "#000000",
                  }}
                >
                  {settings.schoolName || "School Name"}
                </div>
                {settings.affiliationLine ? (
                  <div
                    style={{
                      fontSize: isCompact ? "8.5px" : "10.5px",
                      lineHeight: 1.35,
                      color: "#111827",
                      marginTop: "1px",
                    }}
                  >
                    {settings.affiliationLine}
                  </div>
                ) : null}
                {settings.campusAddress ? (
                  <div
                    data-pdf-address="true"
                    style={{
                      fontSize: isCompact ? "8.5px" : "10.5px",
                      lineHeight: 1.35,
                      color: "#1f2937",
                      paddingBottom: "2px",
                    }}
                  >
                    {settings.campusAddress}
                  </div>
                ) : null}
                <div
                  style={{
                    display: "flex",
                    justifyContent: "center",
                    marginTop: isCompact ? "4px" : "7px",
                  }}
                >
                  <span
                    data-pdf-badge="true"
                    style={{
                      display: "inline-block",
                      fontSize: isCompact ? "9px" : "11.5px",
                      fontWeight: 700,
                      letterSpacing: "0.04em",
                      lineHeight: 1.3,
                      textTransform: "uppercase",
                      padding: isCompact ? "2px 12px 2.5px 12px" : "3px 16px 3.5px 16px",
                      border: "1px solid #000000",
                      backgroundColor: "#f0f0f0",
                      color: "#000000",
                      verticalAlign: "middle",
                    }}
                  >
                    {settings.examTitle || "ADMIT CARD"}
                  </span>
                </div>
              </div>

              {/* Right spacer to keep text strictly centered when logo is present */}
              {settings.logoDataUrl ? <div aria-hidden="true" /> : null}
            </div>
          </div>

          {/* Student Details Grid + Optional Passport Photo Box */}
          <div
            style={{
              borderBottom: "1px solid #000000",
              padding: isCompact ? "3.5px 10px" : "7px 14px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: isCompact ? "10px" : "14px",
            }}
          >
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                fontSize: isCompact ? "10px" : "12px",
                lineHeight: 1.3,
              }}
            >
              <tbody>
                <tr>
                  <td
                    style={{
                      width: isCompact ? "72px" : "88px",
                      fontWeight: 600,
                      color: "#111827",
                      padding: isCompact ? "0.5px 0" : "2px 0",
                      whiteSpace: "nowrap",
                    }}
                  >
                    Student Name
                  </td>
                  <td
                    style={{
                      width: "10px",
                      fontWeight: 600,
                      textAlign: "center",
                      padding: isCompact ? "0.5px 2px" : "2px 2px",
                    }}
                  >
                    :
                  </td>
                  <td
                    style={{
                      fontWeight: 700,
                      color: "#000000",
                      padding: isCompact ? "0.5px 8px 0.5px 2px" : "2px 12px 2px 2px",
                    }}
                  >
                    {student.studentName}
                  </td>
                  <td
                    style={{
                      width: isCompact ? "44px" : "52px",
                      fontWeight: 600,
                      color: "#111827",
                      padding: isCompact ? "0.5px 0" : "2px 0",
                      whiteSpace: "nowrap",
                    }}
                  >
                    Roll No
                  </td>
                  <td
                    style={{
                      width: "10px",
                      fontWeight: 600,
                      textAlign: "center",
                      padding: isCompact ? "0.5px 2px" : "2px 2px",
                    }}
                  >
                    :
                  </td>
                  <td
                    style={{
                      width: isCompact ? "70px" : "96px",
                      fontWeight: 700,
                      color: "#000000",
                      padding: isCompact ? "0.5px 0 0.5px 2px" : "2px 0 2px 2px",
                    }}
                  >
                    {student.rollNo}
                  </td>
                </tr>
                <tr>
                  <td
                    style={{
                      fontWeight: 600,
                      color: "#111827",
                      padding: isCompact ? "0.5px 0" : "2px 0",
                      whiteSpace: "nowrap",
                    }}
                  >
                    Class
                  </td>
                  <td
                    style={{
                      fontWeight: 600,
                      textAlign: "center",
                      padding: isCompact ? "0.5px 2px" : "2px 2px",
                    }}
                  >
                    :
                  </td>
                  <td
                    style={{
                      fontWeight: 700,
                      color: "#000000",
                      padding: isCompact ? "0.5px 8px 0.5px 2px" : "2px 12px 2px 2px",
                    }}
                  >
                    {student.className}
                  </td>
                  <td
                    style={{
                      fontWeight: 600,
                      color: "#111827",
                      padding: isCompact ? "0.5px 0" : "2px 0",
                      whiteSpace: "nowrap",
                    }}
                  >
                    Section
                  </td>
                  <td
                    style={{
                      fontWeight: 600,
                      textAlign: "center",
                      padding: isCompact ? "0.5px 2px" : "2px 2px",
                    }}
                  >
                    :
                  </td>
                  <td
                    style={{
                      fontWeight: 700,
                      color: "#000000",
                      padding: isCompact ? "0.5px 0 0.5px 2px" : "2px 0 2px 2px",
                    }}
                  >
                    {formatSectionDisplay(student.section)}
                  </td>
                </tr>
              </tbody>
            </table>

            {settings.showPhotoBox ? (
              <div
                style={{
                  width: isCompact ? "14.5mm" : "24mm",
                  height: isCompact ? "14.5mm" : "27mm",
                  flexShrink: 0,
                  border: "1px dashed #374151",
                  backgroundColor: "#fafafa",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  textAlign: "center",
                  fontSize: isCompact ? "6px" : "8px",
                  lineHeight: 1.2,
                  color: "#4b5563",
                  padding: "2px",
                  boxSizing: "border-box",
                }}
              >
                Affix Passport Size Photo
              </div>
            ) : null}
          </div>

          {/* Exam Timetable Table (border-separate for razor-uniform grid lines in print & html2canvas) */}
          <div style={{ padding: isCompact ? "3.5px 8px 2px 8px" : "8px 12px 4px 12px" }}>
            <table
              className="timetable-table"
              style={{
                width: "100%",
                borderCollapse: "separate",
                borderSpacing: 0,
                borderTop: "1px solid #000000",
                borderLeft: "1px solid #000000",
                fontSize: tableFontSize,
                lineHeight: 1.35,
              }}
            >
              <thead>
                <tr style={{ backgroundColor: "#ececec" }}>
                  <th
                    style={{
                      borderRight: "1px solid #000000",
                      borderBottom: "1px solid #000000",
                      padding: `${isCompact ? "2.5px" : "4.5px"} 4px ${isCompact ? "3px" : "5px"} 4px`,
                      width: "15%",
                      textAlign: "center",
                      verticalAlign: "middle",
                      fontWeight: 700,
                      color: "#000000",
                    }}
                  >
                    Date
                  </th>
                  <th
                    style={{
                      borderRight: "1px solid #000000",
                      borderBottom: "1px solid #000000",
                      padding: `${isCompact ? "2.5px" : "4.5px"} 4px ${isCompact ? "3px" : "5px"} 4px`,
                      width: "15%",
                      textAlign: "center",
                      verticalAlign: "middle",
                      fontWeight: 700,
                      color: "#000000",
                    }}
                  >
                    Day
                  </th>
                  <th
                    style={{
                      borderRight: "1px solid #000000",
                      borderBottom: "1px solid #000000",
                      padding: `${isCompact ? "2.5px" : "4.5px"} 6px ${isCompact ? "3px" : "5px"} 6px`,
                      width: "27%",
                      textAlign: "left",
                      verticalAlign: "middle",
                      fontWeight: 700,
                      color: "#000000",
                    }}
                  >
                    Subject
                  </th>
                  <th
                    style={{
                      borderRight: "1px solid #000000",
                      borderBottom: "1px solid #000000",
                      padding: `${isCompact ? "2.5px" : "4.5px"} 4px ${isCompact ? "3px" : "5px"} 4px`,
                      width: "23%",
                      textAlign: "center",
                      verticalAlign: "middle",
                      fontWeight: 700,
                      color: "#000000",
                    }}
                  >
                    Time
                  </th>
                  <th
                    style={{
                      borderRight: "1px solid #000000",
                      borderBottom: "1px solid #000000",
                      padding: `${isCompact ? "2.5px" : "4.5px"} 4px ${isCompact ? "3px" : "5px"} 4px`,
                      width: "20%",
                      textAlign: "center",
                      verticalAlign: "middle",
                      fontWeight: 700,
                      color: "#000000",
                    }}
                  >
                    Invigilator Signature
                  </th>
                </tr>
              </thead>
              <tbody>
                {visibleSchedule.length > 0 ? (
                  visibleSchedule.map((row) => (
                    <tr key={row.id}>
                      <td
                        style={{
                          borderRight: "1px solid #000000",
                          borderBottom: "1px solid #000000",
                          padding: `${cellPadY} 3px`,
                          textAlign: "center",
                          verticalAlign: "middle",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {row.displayDate}
                      </td>
                      <td
                        style={{
                          borderRight: "1px solid #000000",
                          borderBottom: "1px solid #000000",
                          padding: `${cellPadY} 3px`,
                          textAlign: "center",
                          verticalAlign: "middle",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {row.day}
                      </td>
                      <td
                        style={{
                          borderRight: "1px solid #000000",
                          borderBottom: "1px solid #000000",
                          padding: `${cellPadY} 6px`,
                          textAlign: "left",
                          verticalAlign: "middle",
                          fontWeight: 600,
                        }}
                      >
                        {row.subject}
                      </td>
                      <td
                        style={{
                          borderRight: "1px solid #000000",
                          borderBottom: "1px solid #000000",
                          padding: `${cellPadY} 3px`,
                          textAlign: "center",
                          verticalAlign: "middle",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {row.time}
                      </td>
                      <td
                        style={{
                          borderRight: "1px solid #000000",
                          borderBottom: "1px solid #000000",
                          padding: `${cellPadY} 4px`,
                          verticalAlign: "middle",
                        }}
                      >
                        &nbsp;
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan={5}
                      style={{
                        borderRight: "1px solid #000000",
                        borderBottom: "1px solid #000000",
                        padding: isCompact ? "10px 6px" : "18px 8px",
                        textAlign: "center",
                        color: "#78350f",
                        backgroundColor: "#fffbeb",
                        fontStyle: "italic",
                      }}
                    >
                      No exam schedule rows found for Class &ldquo;{student.className}&rdquo;.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>

            {schedule.length > maxVisibleRows ? (
              <div
                style={{
                  fontSize: "7px",
                  color: "#4b5563",
                  marginTop: "1px",
                  textAlign: "right",
                }}
              >
                Showing first {maxVisibleRows} of {schedule.length} exams (use 2 cards/page for more rows)
              </div>
            ) : null}
          </div>

          {/* Optional Instructions (fills space above signatures without compressing header or table) */}
          {instructionLines.length > 0 ? (
            <div
              style={{
                padding: isCompact ? "3px 10px 0 10px" : "6px 14px 3px 14px",
                fontSize: isCompact ? "7.4px" : "9.5px",
                lineHeight: isCompact ? 1.2 : 1.4,
                color: "#111827",
              }}
            >
              <span style={{ fontWeight: 700, color: "#000000" }}>Instructions:</span>{" "}
              {instructionLines.length === 1 ? (
                <span>{instructionLines[0]}</span>
              ) : (
                <ul
                  style={{
                    margin: "0.5px 0 0 0",
                    paddingLeft: "14px",
                    listStyleType: "disc",
                  }}
                >
                  {instructionLines.slice(0, isCompact ? 4 : 6).map((line, index) => (
                    <li key={index} style={{ margin: 0, padding: 0 }}>
                      {line}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : null}
        </div>

        {/* Footer Signatures (sits ~1 line below 4 instructions; anchored neatly at bottom when fewer) */}
        <div
          style={{
            display: "flex",
            alignItems: "flex-end",
            justifyContent: "space-between",
            padding: isCompact ? "5px 18px 5px 18px" : "10px 28px 10px 28px",
            fontSize: isCompact ? "9px" : "11.5px",
            lineHeight: 1.2,
            fontWeight: 700,
            color: "#000000",
            flexShrink: 0,
          }}
        >
          <div style={{ textAlign: "center" }}>
            <div
              style={{
                height: isCompact ? "22px" : "36px",
                minWidth: isCompact ? "110px" : "140px",
                display: "flex",
                alignItems: "flex-end",
                justifyContent: "center",
                marginBottom: "1.5px",
              }}
            >
              {settings.classTeacherSignDataUrl ? (
                <img
                  src={settings.classTeacherSignDataUrl}
                  alt="Class Teacher Signature"
                  style={{
                    maxHeight: isCompact ? "22px" : "36px",
                    maxWidth: isCompact ? "104px" : "134px",
                    objectFit: "contain",
                    display: "block",
                  }}
                />
              ) : null}
            </div>
            <div
              data-pdf-sign-label="true"
              style={{
                borderTop: "1px solid #000000",
                paddingTop: "1.5px",
                paddingBottom: "1px",
                minWidth: isCompact ? "110px" : "140px",
              }}
            >
              Class Teacher Sign
            </div>
          </div>

          <div style={{ textAlign: "center" }}>
            <div
              style={{
                height: isCompact ? "22px" : "36px",
                minWidth: isCompact ? "110px" : "140px",
                display: "flex",
                alignItems: "flex-end",
                justifyContent: "center",
                marginBottom: "1.5px",
              }}
            >
              {settings.principalSignDataUrl ? (
                <img
                  src={settings.principalSignDataUrl}
                  alt="Principal Signature"
                  style={{
                    maxHeight: isCompact ? "22px" : "36px",
                    maxWidth: isCompact ? "104px" : "134px",
                    objectFit: "contain",
                    display: "block",
                  }}
                />
              ) : null}
            </div>
            <div
              data-pdf-sign-label="true"
              style={{
                borderTop: "1px solid #000000",
                paddingTop: "1.5px",
                paddingBottom: "1px",
                minWidth: isCompact ? "110px" : "140px",
              }}
            >
              Principal Sign
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
