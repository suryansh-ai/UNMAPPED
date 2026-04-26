const MAX_UPLOAD_SIZE_BYTES = 50 * 1024 * 1024;
const MAX_UPLOAD_ROWS = 100_000;

export type UploadFormat = "csv" | "json";

export type ParsedUpload = {
  format: UploadFormat;
  headers: string[];
  rows: Record<string, unknown>[];
};

export class UploadError extends Error {
  constructor(
    message: string,
    public readonly status: 400 | 413,
  ) {
    super(message);
    this.name = "UploadError";
  }
}

function getFileExtension(fileName: string): string | null {
  const trimmedName = fileName.trim().toLowerCase();
  const dotIndex = trimmedName.lastIndexOf(".");
  if (dotIndex < 0 || dotIndex === trimmedName.length - 1) {
    return null;
  }
  return trimmedName.slice(dotIndex + 1);
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function arePlainRecords(
  values: unknown[],
): values is Record<string, unknown>[] {
  return values.every(isPlainRecord);
}

function parseCsvRows(text: string): string[][] {
  const cleanedText = text.replace(/^\uFEFF/, "");
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = "";
  let inQuotes = false;
  let fieldWasQuoted = false;

  const pushField = () => {
    const normalizedValue = fieldWasQuoted ? currentField : currentField.trim();
    currentRow.push(normalizedValue);
    currentField = "";
    fieldWasQuoted = false;
  };

  const pushRow = () => {
    rows.push(currentRow);
    currentRow = [];
  };

  for (let index = 0; index < cleanedText.length; index += 1) {
    const character = cleanedText[index];

    if (inQuotes) {
      if (character === "\"" && cleanedText[index + 1] === "\"") {
        currentField += "\"";
        index += 1;
        continue;
      }

      if (character === "\"") {
        inQuotes = false;
        continue;
      }

      currentField += character;
      continue;
    }

    if (character === "\"" && currentField.trim().length === 0) {
      currentField = "";
      inQuotes = true;
      fieldWasQuoted = true;
      continue;
    }

    if (character === ",") {
      pushField();
      continue;
    }

    if (character === "\r") {
      pushField();
      pushRow();
      if (cleanedText[index + 1] === "\n") {
        index += 1;
      }
      continue;
    }

    if (character === "\n") {
      pushField();
      pushRow();
      continue;
    }

    currentField += character;
  }

  pushField();
  pushRow();

  return rows.filter((row) => row.some((cell) => cell.trim().length > 0));
}

function buildRowObjects(headers: string[], rows: string[][]): Record<string, unknown>[] {
  return rows.map((row) => {
    const record: Record<string, unknown> = {};

    headers.forEach((header, index) => {
      record[header] = row[index] ?? "";
    });

    return record;
  });
}

function parseJsonUpload(text: string): ParsedUpload {
  let parsed: unknown;

  try {
    parsed = JSON.parse(text);
  } catch (error) {
    throw new UploadError(
      `Invalid JSON file: ${error instanceof Error ? error.message : "unknown parse error"}`,
      400,
    );
  }

  const rows: unknown[] = Array.isArray(parsed) ? parsed : [parsed];

  if (rows.length === 0) {
    throw new UploadError("JSON file is empty", 400);
  }

  if (!arePlainRecords(rows)) {
    throw new UploadError("JSON file must contain an object or an array of objects", 400);
  }

  const firstRow = rows[0];

  if (!firstRow) {
    throw new UploadError("JSON file must contain at least one object", 400);
  }

  const headers = Object.keys(firstRow);

  if (headers.length === 0) {
    throw new UploadError("JSON file must contain at least one field", 400);
  }

  if (rows.length > MAX_UPLOAD_ROWS) {
    throw new UploadError(`Upload exceeds the maximum row limit of ${MAX_UPLOAD_ROWS}`, 413);
  }

  return {
    format: "json",
    headers,
    rows,
  };
}

function parseCsvUpload(text: string): ParsedUpload {
  const rows = parseCsvRows(text);

  if (rows.length === 0) {
    throw new UploadError("Empty CSV file", 400);
  }

  const headerRow = rows[0];

  if (!headerRow) {
    throw new UploadError("CSV file must contain at least one header row", 400);
  }

  const dataRows = rows.slice(1);
  const headers = headerRow.map((header) => header.trim()).filter(Boolean);

  if (headers.length === 0) {
    throw new UploadError("CSV file must contain at least one header", 400);
  }

  if (dataRows.length > MAX_UPLOAD_ROWS) {
    throw new UploadError(`Upload exceeds the maximum row limit of ${MAX_UPLOAD_ROWS}`, 413);
  }

  return {
    format: "csv",
    headers,
    rows: buildRowObjects(headers, dataRows),
  };
}

export function validateUploadFile(file: File): void {
  if (file.size <= 0) {
    throw new UploadError("Uploaded file is empty", 400);
  }

  if (file.size > MAX_UPLOAD_SIZE_BYTES) {
    throw new UploadError("Uploaded file exceeds the 50MB limit", 413);
  }

  const extension = getFileExtension(file.name);

  if (extension !== "csv" && extension !== "json") {
    throw new UploadError("Only .csv and .json files are supported", 400);
  }

  const mimeType = file.type.trim().toLowerCase();
  const allowedMimeTypes = new Set([
    "",
    "text/csv",
    "application/csv",
    "text/plain",
    "application/json",
    "text/json",
  ]);

  if (mimeType && !allowedMimeTypes.has(mimeType)) {
    throw new UploadError(`Unsupported file type: ${file.type}`, 400);
  }
}

export async function parseUploadedFile(file: File): Promise<ParsedUpload> {
  validateUploadFile(file);

  const text = await file.text();
  const extension = getFileExtension(file.name);

  if (extension === "json") {
    return parseJsonUpload(text);
  }

  return parseCsvUpload(text);
}
