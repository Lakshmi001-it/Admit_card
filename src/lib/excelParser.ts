import * as XLSX from "xlsx";
import type {
  CombinedParseResult,
  ParseErrorInfo,
  ParseResult,
  ScheduleEntry,
  StudentRecord,
} from "@/types/admitCard";

const STUDENT_REQUIRED_COLUMNS = ["Roll No", "Student Name", "Class", "Section"] as const;
const SCHEDULE_REQUIRED_COLUMNS = ["Class", "Date", "Subject", "Time"] as const;

const DAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;

const MONTH_MAP: Record<string, number> = {
  jan: 1,
  january: 1,
  feb: 2,
  february: 2,
  mar: 3,
  march: 3,
  apr: 4,
  april: 4,
  may: 5,
  jun: 6,
  june: 6,
  jul: 7,
  july: 7,
  aug: 8,
  august: 8,
  sep: 9,
  sept: 9,
  september: 9,
  oct: 10,
  october: 10,
  nov: 11,
  november: 11,
  dec: 12,
  december: 12,
};

export function cleanText(value: unknown): string {
  if (value === null || value === undefined) return "";
  return String(value).replace(/\s+/g, " ").trim();
}

export function normalizeClassKey(value: unknown): string {
  return cleanText(value).toLowerCase();
}

export function normalizeHeader(value: unknown): string {
  return cleanText(value)
    .toLowerCase()
    .replace(/[_-]+/g, " ")
    .replace(/\./g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function compareClassNames(a: string, b: string): number {
  const numA = Number(a);
  const numB = Number(b);
  const aIsNum = a !== "" && !Number.isNaN(numA);
  const bIsNum = b !== "" && !Number.isNaN(numB);

  if (aIsNum && bIsNum) return numA - numB;
  if (aIsNum) return -1;
  if (bIsNum) return 1;

  return a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" });
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function formatDateDMY(year: number, month: number, day: number): string {
  return `${pad2(day)}-${pad2(month)}-${year}`;
}

function isValidCalendarDate(year: number, month: number, day: number): boolean {
  if (year < 1900 || year > 2150 || month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }
  const d = new Date(year, month - 1, day);
  return d.getFullYear() === year && d.getMonth() === month - 1 && d.getDate() === day;
}

function normalizeYear(rawYear: number): number {
  if (rawYear < 100) {
    return rawYear >= 70 ? 1900 + rawYear : 2000 + rawYear;
  }
  return rawYear;
}

export interface ParsedDateInfo {
  displayDate: string;
  day: string;
  sortTimestamp: number;
  valid: boolean;
}

export function parseExcelDateValue(rawValue: unknown): ParsedDateInfo {
  if (rawValue === null || rawValue === undefined || cleanText(rawValue) === "") {
    return { displayDate: "", day: "", sortTimestamp: Number.MAX_SAFE_INTEGER, valid: false };
  }

  // 1. JS Date object
  if (rawValue instanceof Date && !Number.isNaN(rawValue.getTime())) {
    const year = rawValue.getFullYear();
    const month = rawValue.getMonth() + 1;
    const day = rawValue.getDate();
    const d = new Date(year, month - 1, day);
    return {
      displayDate: formatDateDMY(year, month, day),
      day: DAY_NAMES[d.getDay()],
      sortTimestamp: Date.UTC(year, month - 1, day),
      valid: true,
    };
  }

  // 2. Excel serial date number (or numeric string that looks like an Excel serial date)
  const numericVal =
    typeof rawValue === "number"
      ? rawValue
      : /^\d{5}(\.\d+)?$/.test(cleanText(rawValue))
        ? Number(cleanText(rawValue))
        : Number.NaN;

  if (!Number.isNaN(numericVal) && numericVal > 20000 && numericVal < 80000) {
    const parsed = XLSX.SSF.parse_date_code(numericVal);
    if (parsed && isValidCalendarDate(parsed.y, parsed.m, parsed.d)) {
      const d = new Date(parsed.y, parsed.m - 1, parsed.d);
      return {
        displayDate: formatDateDMY(parsed.y, parsed.m, parsed.d),
        day: DAY_NAMES[d.getDay()],
        sortTimestamp: Date.UTC(parsed.y, parsed.m - 1, parsed.d),
        valid: true,
      };
    }
  }

  const str = cleanText(rawValue);

  // 3. YYYY-MM-DD / YYYY/MM/DD / YYYY.MM.DD (with optional time suffix)
  const isoMatch = str.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:\s|T|$)/);
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]);
    const day = Number(isoMatch[3]);
    if (isValidCalendarDate(year, month, day)) {
      const d = new Date(year, month - 1, day);
      return {
        displayDate: formatDateDMY(year, month, day),
        day: DAY_NAMES[d.getDay()],
        sortTimestamp: Date.UTC(year, month - 1, day),
        valid: true,
      };
    }
  }

  // 4. DD-MM-YYYY / DD/MM/YYYY / DD.MM.YYYY (defaults to DD-MM-YYYY; swaps if second part > 12)
  const dmyMatch = str.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})(?:\s|T|$)/);
  if (dmyMatch) {
    let first = Number(dmyMatch[1]);
    let second = Number(dmyMatch[2]);
    const year = normalizeYear(Number(dmyMatch[3]));

    if (second > 12 && first <= 12) {
      const tmp = first;
      first = second;
      second = tmp;
    }

    if (isValidCalendarDate(year, second, first)) {
      const d = new Date(year, second - 1, first);
      return {
        displayDate: formatDateDMY(year, second, first),
        day: DAY_NAMES[d.getDay()],
        sortTimestamp: Date.UTC(year, second - 1, first),
        valid: true,
      };
    }
  }

  // 5. DD-MMM-YYYY or DD MMM YYYY (e.g., 14-Dec-2026)
  const dMonYMatch = str.match(/^(\d{1,2})[-/\s,]+([A-Za-z]{3,9})[-/\s,]+(\d{2,4})$/);
  if (dMonYMatch) {
    const day = Number(dMonYMatch[1]);
    const month = MONTH_MAP[dMonYMatch[2].toLowerCase()];
    const year = normalizeYear(Number(dMonYMatch[3]));
    if (month && isValidCalendarDate(year, month, day)) {
      const d = new Date(year, month - 1, day);
      return {
        displayDate: formatDateDMY(year, month, day),
        day: DAY_NAMES[d.getDay()],
        sortTimestamp: Date.UTC(year, month - 1, day),
        valid: true,
      };
    }
  }

  // 6. MMM DD, YYYY (e.g., Dec 14, 2026)
  const monDYMatch = str.match(/^([A-Za-z]{3,9})[-/\s]+(\d{1,2})[-/\s,]+(\d{2,4})$/);
  if (monDYMatch) {
    const month = MONTH_MAP[monDYMatch[1].toLowerCase()];
    const day = Number(monDYMatch[2]);
    const year = normalizeYear(Number(monDYMatch[3]));
    if (month && isValidCalendarDate(year, month, day)) {
      const d = new Date(year, month - 1, day);
      return {
        displayDate: formatDateDMY(year, month, day),
        day: DAY_NAMES[d.getDay()],
        sortTimestamp: Date.UTC(year, month - 1, day),
        valid: true,
      };
    }
  }

  // 7. Fallback native Date.parse
  const fallbackMs = Date.parse(str);
  if (!Number.isNaN(fallbackMs)) {
    const d = new Date(fallbackMs);
    const year = d.getFullYear();
    const month = d.getMonth() + 1;
    const day = d.getDate();
    if (isValidCalendarDate(year, month, day)) {
      return {
        displayDate: formatDateDMY(year, month, day),
        day: DAY_NAMES[d.getDay()],
        sortTimestamp: Date.UTC(year, month - 1, day),
        valid: true,
      };
    }
  }

  return {
    displayDate: str,
    day: "—",
    sortTimestamp: Number.MAX_SAFE_INTEGER,
    valid: false,
  };
}

function formatExcelTimeValue(rawValue: unknown): string {
  if (rawValue === null || rawValue === undefined) return "";
  if (typeof rawValue === "number" && rawValue >= 0 && rawValue < 1) {
    const totalMinutes = Math.round(rawValue * 24 * 60);
    const hours24 = Math.floor(totalMinutes / 60) % 24;
    const minutes = totalMinutes % 60;
    const period = hours24 >= 12 ? "PM" : "AM";
    const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
    return `${pad2(hours12)}:${pad2(minutes)} ${period}`;
  }
  return cleanText(rawValue);
}

function findHeaderRow(rows: unknown[][], requiredNormalized: string[]): number {
  const maxScan = Math.min(rows.length, 10);
  let bestRowIndex = 0;
  let bestMatchCount = -1;

  for (let i = 0; i < maxScan; i++) {
    const row = rows[i] ?? [];
    const normalizedCells = new Set(row.map((c) => normalizeHeader(c)).filter(Boolean));
    const matches = requiredNormalized.filter((req) => normalizedCells.has(req)).length;
    if (matches > bestMatchCount) {
      bestMatchCount = matches;
      bestRowIndex = i;
    }
    if (matches === requiredNormalized.length) {
      return i;
    }
  }

  // Fallback to first non-empty row if nothing matched closely
  if (bestMatchCount <= 0) {
    for (let i = 0; i < maxScan; i++) {
      const row = rows[i] ?? [];
      if (row.some((c) => cleanText(c) !== "")) return i;
    }
  }

  return bestRowIndex;
}

function buildMissingColumnError(
  label: string,
  expected: readonly string[],
  found: string[],
  sheetName: string
): ParseErrorInfo {
  const missing = expected.filter(
    (col) => !found.some((f) => normalizeHeader(f) === normalizeHeader(col))
  );
  return {
    title: `Missing required columns in ${label}`,
    message: `Sheet "${sheetName}" is missing: ${missing.join(", ")}. Please check your column headers and try again.`,
    expectedColumns: [...expected],
    foundColumns: found.length > 0 ? found : ["(No header columns found)"],
  };
}

function parseStudentsSheet(sheet: XLSX.WorkSheet, sheetName: string): ParseResult<StudentRecord> {
  const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, raw: true, defval: "" });
  if (rows.length === 0) {
    return {
      data: [],
      sheetName,
      foundColumns: [],
      skippedRows: 0,
      warnings: [],
      error: {
        title: "Empty Student List sheet",
        message: `Sheet "${sheetName}" has no data rows.`,
        expectedColumns: [...STUDENT_REQUIRED_COLUMNS],
        foundColumns: [],
      },
    };
  }

  const requiredNorm = STUDENT_REQUIRED_COLUMNS.map((c) => normalizeHeader(c));
  const headerIdx = findHeaderRow(rows, requiredNorm);
  const headerRow = rows[headerIdx] ?? [];

  const foundColumns = headerRow.map((h) => cleanText(h)).filter(Boolean);
  const colIndexMap = new Map<string, number>();
  headerRow.forEach((h, idx) => {
    const key = normalizeHeader(h);
    if (key && !colIndexMap.has(key)) {
      colIndexMap.set(key, idx);
    }
  });

  const missingCols = STUDENT_REQUIRED_COLUMNS.filter((c) => !colIndexMap.has(normalizeHeader(c)));
  if (missingCols.length > 0) {
    return {
      data: [],
      sheetName,
      foundColumns,
      skippedRows: 0,
      warnings: [],
      error: buildMissingColumnError("Student List", STUDENT_REQUIRED_COLUMNS, foundColumns, sheetName),
    };
  }

  const rollIdx = colIndexMap.get(normalizeHeader("Roll No"))!;
  const nameIdx = colIndexMap.get(normalizeHeader("Student Name"))!;
  const classIdx = colIndexMap.get(normalizeHeader("Class"))!;
  const sectionIdx = colIndexMap.get(normalizeHeader("Section"))!;

  const students: StudentRecord[] = [];
  const warnings: string[] = [];
  let skippedRows = 0;

  for (let i = headerIdx + 1; i < rows.length; i++) {
    const row = rows[i] ?? [];
    const rollNo = cleanText(row[rollIdx]);
    const studentName = cleanText(row[nameIdx]);
    const className = cleanText(row[classIdx]);
    const section = cleanText(row[sectionIdx]);

    // Skip blank trailing or empty rows
    if (!rollNo && !studentName && !className && !section) {
      continue;
    }

    if (!studentName || !className) {
      skippedRows++;
      warnings.push(
        `Row ${i + 1} skipped: missing ${!studentName ? "Student Name" : "Class"}.`
      );
      continue;
    }

    students.push({
      id: `student-${i}-${rollNo || students.length + 1}`,
      rollNo: rollNo || "—",
      studentName,
      className,
      classKey: normalizeClassKey(className),
      section: section || "—",
      sectionKey: normalizeClassKey(section),
    });
  }

  if (students.length === 0) {
    return {
      data: [],
      sheetName,
      foundColumns,
      skippedRows,
      warnings,
      error: {
        title: "No valid student records found",
        message: `Sheet "${sheetName}" matched the required headers, but contained no valid student rows.`,
        expectedColumns: [...STUDENT_REQUIRED_COLUMNS],
        foundColumns,
      },
    };
  }

  return { data: students, sheetName, foundColumns, skippedRows, warnings };
}

function parseScheduleSheet(sheet: XLSX.WorkSheet, sheetName: string): ParseResult<ScheduleEntry> {
  const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, raw: true, defval: "" });
  if (rows.length === 0) {
    return {
      data: [],
      sheetName,
      foundColumns: [],
      skippedRows: 0,
      warnings: [],
      error: {
        title: "Empty Exam Schedule sheet",
        message: `Sheet "${sheetName}" has no data rows.`,
        expectedColumns: [...SCHEDULE_REQUIRED_COLUMNS],
        foundColumns: [],
      },
    };
  }

  const requiredNorm = SCHEDULE_REQUIRED_COLUMNS.map((c) => normalizeHeader(c));
  const headerIdx = findHeaderRow(rows, requiredNorm);
  const headerRow = rows[headerIdx] ?? [];

  const foundColumns = headerRow.map((h) => cleanText(h)).filter(Boolean);
  const colIndexMap = new Map<string, number>();
  headerRow.forEach((h, idx) => {
    const key = normalizeHeader(h);
    if (key && !colIndexMap.has(key)) {
      colIndexMap.set(key, idx);
    }
  });

  const missingCols = SCHEDULE_REQUIRED_COLUMNS.filter((c) => !colIndexMap.has(normalizeHeader(c)));
  if (missingCols.length > 0) {
    return {
      data: [],
      sheetName,
      foundColumns,
      skippedRows: 0,
      warnings: [],
      error: buildMissingColumnError("Exam Schedule", SCHEDULE_REQUIRED_COLUMNS, foundColumns, sheetName),
    };
  }

  const classIdx = colIndexMap.get(normalizeHeader("Class"))!;
  const dateIdx = colIndexMap.get(normalizeHeader("Date"))!;
  const subjectIdx = colIndexMap.get(normalizeHeader("Subject"))!;
  const timeIdx = colIndexMap.get(normalizeHeader("Time"))!;

  const entries: ScheduleEntry[] = [];
  const warnings: string[] = [];
  let skippedRows = 0;

  for (let i = headerIdx + 1; i < rows.length; i++) {
    const row = rows[i] ?? [];
    const className = cleanText(row[classIdx]);
    const rawDateCell = row[dateIdx];
    const subject = cleanText(row[subjectIdx]);
    const time = formatExcelTimeValue(row[timeIdx]);

    if (!className && cleanText(rawDateCell) === "" && !subject && !time) {
      continue;
    }

    if (!className || !subject) {
      skippedRows++;
      warnings.push(
        `Row ${i + 1} skipped: missing ${!className ? "Class" : "Subject"}.`
      );
      continue;
    }

    const parsedDate = parseExcelDateValue(rawDateCell);
    if (!parsedDate.valid && cleanText(rawDateCell) !== "") {
      warnings.push(
        `Row ${i + 1} (${className} - ${subject}): could not parse date "${cleanText(rawDateCell)}".`
      );
    }

    entries.push({
      id: `schedule-${i}-${normalizeClassKey(className)}`,
      className,
      classKey: normalizeClassKey(className),
      rawDate: cleanText(rawDateCell),
      displayDate: parsedDate.displayDate || "—",
      day: parsedDate.day || "—",
      subject,
      time: time || "—",
      sortTimestamp: parsedDate.sortTimestamp,
      rowOrder: i,
    });
  }

  // Sort chronologically by date, then keep original row order
  entries.sort((a, b) => {
    if (a.sortTimestamp !== b.sortTimestamp) {
      return a.sortTimestamp - b.sortTimestamp;
    }
    return a.rowOrder - b.rowOrder;
  });

  if (entries.length === 0) {
    return {
      data: [],
      sheetName,
      foundColumns,
      skippedRows,
      warnings,
      error: {
        title: "No valid schedule entries found",
        message: `Sheet "${sheetName}" matched the required headers, but contained no valid exam rows.`,
        expectedColumns: [...SCHEDULE_REQUIRED_COLUMNS],
        foundColumns,
      },
    };
  }

  return { data: entries, sheetName, foundColumns, skippedRows, warnings };
}

function findMatchingSheetName(sheetNames: string[], candidates: string[]): string | undefined {
  for (const candidate of candidates) {
    const match = sheetNames.find((name) => normalizeHeader(name) === normalizeHeader(candidate));
    if (match) return match;
  }
  return undefined;
}

async function readWorkbookFromFile(file: File): Promise<XLSX.WorkBook> {
  const buffer = await file.arrayBuffer();
  return XLSX.read(buffer, { type: "array", raw: true });
}

export async function detectCombinedWorkbook(file: File): Promise<CombinedParseResult> {
  try {
    const workbook = await readWorkbookFromFile(file);
    const classSheetName = findMatchingSheetName(workbook.SheetNames, [
      "class",
      "students",
      "student list",
      "student_list",
    ]);
    const scheduleSheetName = findMatchingSheetName(workbook.SheetNames, [
      "schedule",
      "exam schedule",
      "timetable",
      "time table",
    ]);

    if (classSheetName && scheduleSheetName && classSheetName !== scheduleSheetName) {
      const students = parseStudentsSheet(workbook.Sheets[classSheetName], classSheetName);
      const schedule = parseScheduleSheet(workbook.Sheets[scheduleSheetName], scheduleSheetName);
      return {
        isCombined: true,
        students,
        schedule,
      };
    }

    return { isCombined: false };
  } catch (err) {
    return {
      isCombined: false,
      error: {
        title: "Unable to read workbook",
        message: err instanceof Error ? err.message : "The selected file could not be parsed as an Excel/CSV file.",
      },
    };
  }
}

export async function parseCombinedWorkbookStrict(file: File): Promise<CombinedParseResult> {
  const detected = await detectCombinedWorkbook(file);
  if (detected.isCombined || detected.error) {
    return detected;
  }

  const workbook = await readWorkbookFromFile(file);
  return {
    isCombined: false,
    error: {
      title: "Combined sheets not found",
      message: `Expected sheets named "Class" and "schedule" in this workbook. Found sheets: ${
        workbook.SheetNames.join(", ") || "None"
      }.`,
    },
  };
}

export async function parseStudentsFile(file: File): Promise<{
  students: ParseResult<StudentRecord>;
  bonusSchedule?: ParseResult<ScheduleEntry>;
}> {
  try {
    const workbook = await readWorkbookFromFile(file);
    const classSheetName =
      findMatchingSheetName(workbook.SheetNames, ["class", "students", "student list"]) ??
      workbook.SheetNames[0];
    const scheduleSheetName = findMatchingSheetName(workbook.SheetNames, [
      "schedule",
      "exam schedule",
      "timetable",
    ]);

    const students = parseStudentsSheet(workbook.Sheets[classSheetName], classSheetName);
    let bonusSchedule: ParseResult<ScheduleEntry> | undefined;

    if (scheduleSheetName && scheduleSheetName !== classSheetName) {
      const candidateSchedule = parseScheduleSheet(
        workbook.Sheets[scheduleSheetName],
        scheduleSheetName
      );
      if (!candidateSchedule.error) {
        bonusSchedule = candidateSchedule;
      }
    }

    return { students, bonusSchedule };
  } catch (err) {
    return {
      students: {
        data: [],
        sheetName: "",
        foundColumns: [],
        skippedRows: 0,
        warnings: [],
        error: {
          title: "Failed to read Student List file",
          message:
            err instanceof Error
              ? err.message
              : "Please upload a valid .xlsx, .xls, or .csv file.",
          expectedColumns: [...STUDENT_REQUIRED_COLUMNS],
        },
      },
    };
  }
}

export async function parseScheduleFile(file: File): Promise<{
  schedule: ParseResult<ScheduleEntry>;
  bonusStudents?: ParseResult<StudentRecord>;
}> {
  try {
    const workbook = await readWorkbookFromFile(file);
    const scheduleSheetName =
      findMatchingSheetName(workbook.SheetNames, ["schedule", "exam schedule", "timetable"]) ??
      workbook.SheetNames[0];
    const classSheetName = findMatchingSheetName(workbook.SheetNames, [
      "class",
      "students",
      "student list",
    ]);

    const schedule = parseScheduleSheet(workbook.Sheets[scheduleSheetName], scheduleSheetName);
    let bonusStudents: ParseResult<StudentRecord> | undefined;

    if (classSheetName && classSheetName !== scheduleSheetName) {
      const candidateStudents = parseStudentsSheet(workbook.Sheets[classSheetName], classSheetName);
      if (!candidateStudents.error) {
        bonusStudents = candidateStudents;
      }
    }

    return { schedule, bonusStudents };
  } catch (err) {
    return {
      schedule: {
        data: [],
        sheetName: "",
        foundColumns: [],
        skippedRows: 0,
        warnings: [],
        error: {
          title: "Failed to read Exam Schedule file",
          message:
            err instanceof Error
              ? err.message
              : "Please upload a valid .xlsx, .xls, or .csv file.",
          expectedColumns: [...SCHEDULE_REQUIRED_COLUMNS],
        },
      },
    };
  }
}

export function groupScheduleByClass(schedule: ScheduleEntry[]): Map<string, ScheduleEntry[]> {
  const map = new Map<string, ScheduleEntry[]>();
  for (const entry of schedule) {
    const existing = map.get(entry.classKey);
    if (existing) {
      existing.push(entry);
    } else {
      map.set(entry.classKey, [entry]);
    }
  }
  for (const [, list] of map) {
    list.sort((a, b) => {
      if (a.sortTimestamp !== b.sortTimestamp) {
        return a.sortTimestamp - b.sortTimestamp;
      }
      return a.rowOrder - b.rowOrder;
    });
  }
  return map;
}
