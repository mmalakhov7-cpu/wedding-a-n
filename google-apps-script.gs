const SPREADSHEET_ID = "1fswcH1XmFnQP5Kf3co_MLGpEQGVus7ioTDcpVKXw6vA";
const RESPONSES_SHEET_NAME = "Ответы гостей";
const SUMMARY_SHEET_NAME = "Сводка";

const DRINK_OPTIONS = [
  "Красное вино",
  "Белое вино",
  "Шампанское",
  "Виски",
  "Коньяк",
  "Водка",
  "Не буду пить алкоголь",
];

const RESPONSE_HEADERS = [
  "Дата ответа",
  "Имя",
  "Фамилия",
  "ФИО",
  "Присутствие",
  "Алкоголь",
  ...DRINK_OPTIONS,
  "Дата на сайте",
  "Источник",
  "User Agent",
];

function setupWeddingSheet() {
  const spreadsheet = SpreadsheetApp.openById(SPREADSHEET_ID);
  const responsesSheet = getOrCreateSheet_(spreadsheet, RESPONSES_SHEET_NAME);
  const summarySheet = getOrCreateSheet_(spreadsheet, SUMMARY_SHEET_NAME);

  ensureResponseHeaders_(responsesSheet);
  formatResponsesSheet_(responsesSheet);
  updateSummary_(responsesSheet, summarySheet);

  return createJsonResponse_({
    ok: true,
    message: "Таблица готова",
    spreadsheetUrl: spreadsheet.getUrl(),
  });
}

function doGet() {
  setupWeddingSheet();

  return createJsonResponse_({
    ok: true,
    message: "Wedding RSVP endpoint is ready",
  });
}

function doPost(event) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);

  try {
    const spreadsheet = SpreadsheetApp.openById(SPREADSHEET_ID);
    const responsesSheet = getOrCreateSheet_(spreadsheet, RESPONSES_SHEET_NAME);
    const summarySheet = getOrCreateSheet_(spreadsheet, SUMMARY_SHEET_NAME);
    ensureResponseHeaders_(responsesSheet);

    const payload = parsePayload_(event);
    const response = normalizeResponse_(payload, event);
    const row = buildResponseRow_(response);
    const existingRow = findExistingResponseRow_(responsesSheet, response.fullName);

    if (existingRow) {
      responsesSheet.getRange(existingRow, 1, 1, row.length).setValues([row]);
    } else {
      responsesSheet.appendRow(row);
    }

    formatResponsesSheet_(responsesSheet);
    updateSummary_(responsesSheet, summarySheet);

    return createJsonResponse_({
      ok: true,
      updated: Boolean(existingRow),
      fullName: response.fullName,
    });
  } catch (error) {
    return createJsonResponse_({
      ok: false,
      error: String(error && error.message ? error.message : error),
    });
  } finally {
    lock.releaseLock();
  }
}

function testSubmitWeddingResponse() {
  return doPost({
    postData: {
      contents: JSON.stringify({
        firstName: "Наталья",
        lastName: "Иванова",
        name: "Иванова Наталья",
        presence: "Буду",
        drinks: ["Шампанское", "Белое вино"],
        savedAt: new Date().toISOString(),
        source: "manual-test",
      }),
    },
    parameter: {},
  });
}

function getOrCreateSheet_(spreadsheet, name) {
  return spreadsheet.getSheetByName(name) || spreadsheet.insertSheet(name);
}

function ensureResponseHeaders_(sheet) {
  const maxColumns = Math.max(sheet.getLastColumn(), RESPONSE_HEADERS.length);
  const currentHeaders = sheet.getRange(1, 1, 1, maxColumns).getValues()[0].map(normalizeText_);
  const hasHeaders = RESPONSE_HEADERS.every((header, index) => currentHeaders[index] === header);

  if (hasHeaders) return;

  const lastRow = sheet.getLastRow();
  const oldHeaderIndexes = createHeaderIndex_(currentHeaders);

  if (lastRow <= 1 || !currentHeaders.some(Boolean)) {
    sheet.getRange(1, 1, 1, RESPONSE_HEADERS.length).setValues([RESPONSE_HEADERS]);
    return;
  }

  const rows = sheet.getRange(2, 1, lastRow - 1, maxColumns).getValues();
  const migratedRows = rows.map((row) => migrateResponseRow_(row, oldHeaderIndexes));

  sheet.getRange(1, 1, lastRow, maxColumns).clearContent();
  sheet.getRange(1, 1, 1, RESPONSE_HEADERS.length).setValues([RESPONSE_HEADERS]);

  if (migratedRows.length) {
    sheet.getRange(2, 1, migratedRows.length, RESPONSE_HEADERS.length).setValues(migratedRows);
  }
}

function createHeaderIndex_(headers) {
  return headers.reduce((indexMap, header, index) => {
    if (header && indexMap[header] == null) {
      indexMap[header] = index;
    }

    return indexMap;
  }, {});
}

function migrateResponseRow_(row, oldHeaderIndexes) {
  return RESPONSE_HEADERS.map((header) => {
    const directIndex = oldHeaderIndexes[header];

    if (directIndex != null) {
      return row[directIndex];
    }

    if ((header === "Виски" || header === "Коньяк") && oldHeaderIndexes["Виски/коньяк"] != null) {
      return row[oldHeaderIndexes["Виски/коньяк"]];
    }

    return "";
  });
}

function parsePayload_(event) {
  const raw = event && event.postData && event.postData.contents
    ? event.postData.contents
    : "";

  if (raw) {
    try {
      return JSON.parse(raw);
    } catch (error) {
      return event.parameter || {};
    }
  }

  return event && event.parameter ? event.parameter : {};
}

function normalizeResponse_(payload, event) {
  const firstName = normalizeText_(payload.firstName || payload.displayName || "");
  const lastName = normalizeText_(payload.lastName || "");
  const fallbackName = normalizeText_(payload.name || "");
  const fullName = normalizeText_(
    payload.fullName || fallbackName || [lastName, firstName].filter(Boolean).join(" ")
  );

  if (!firstName && !fullName) {
    throw new Error("Не передано имя гостя");
  }

  const resolvedFirstName = firstName || fullName.split(" ")[1] || fullName.split(" ")[0] || "";
  const resolvedLastName = lastName || fullName.split(" ")[0] || "";
  const resolvedFullName = fullName || [resolvedLastName, resolvedFirstName].filter(Boolean).join(" ");
  const drinks = normalizeDrinks_(payload.drinks || payload.drink || []);

  return {
    firstName: resolvedFirstName,
    lastName: resolvedLastName,
    fullName: resolvedFullName,
    presence: normalizeText_(payload.presence || ""),
    drinks,
    savedAt: normalizeText_(payload.savedAt || ""),
    source: normalizeText_(payload.source || "wedding-site"),
    userAgent: normalizeText_(
      payload.userAgent ||
      (event && event.parameter && event.parameter.userAgent) ||
      ""
    ),
  };
}

function normalizeText_(value) {
  return String(value == null ? "" : value).trim().replace(/\s+/g, " ");
}

function normalizeDrinks_(value) {
  const drinks = Array.isArray(value)
    ? value.map(normalizeText_).filter(Boolean)
    : String(value == null ? "" : value)
      .split(",")
      .map(normalizeText_)
      .filter(Boolean);

  return Array.from(new Set(drinks.flatMap((drink) => (
    drink === "Виски/коньяк" ? ["Виски", "Коньяк"] : [drink]
  ))));
}

function buildResponseRow_(response) {
  const drinkSet = new Set(response.drinks);

  return [
    new Date(),
    response.firstName,
    response.lastName,
    response.fullName,
    response.presence,
    response.drinks.join(", "),
    ...DRINK_OPTIONS.map((drink) => (drinkSet.has(drink) ? "Да" : "")),
    response.savedAt,
    response.source,
    response.userAgent,
  ];
}

function findExistingResponseRow_(sheet, fullName) {
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return null;

  const values = sheet.getRange(2, 4, lastRow - 1, 1).getValues();
  const normalizedFullName = normalizeText_(fullName).toLocaleLowerCase("ru-RU");

  for (let index = 0; index < values.length; index += 1) {
    const rowFullName = normalizeText_(values[index][0]).toLocaleLowerCase("ru-RU");
    if (rowFullName === normalizedFullName) return index + 2;
  }

  return null;
}

function formatResponsesSheet_(sheet) {
  sheet.setFrozenRows(1);
  sheet.getRange(1, 1, 1, RESPONSE_HEADERS.length)
    .setFontWeight("bold")
    .setBackground("#f2e6d8")
    .setFontColor("#4b4b43");
  sheet.autoResizeColumns(1, RESPONSE_HEADERS.length);
  sheet.getRange("A:A").setNumberFormat("dd.MM.yyyy HH:mm");
}

function updateSummary_(responsesSheet, summarySheet) {
  const lastRow = responsesSheet.getLastRow();
  const rows = lastRow > 1
    ? responsesSheet.getRange(2, 1, lastRow - 1, RESPONSE_HEADERS.length).getValues()
    : [];

  const total = rows.length;
  const willAttend = rows.filter((row) => row[4] === "Буду").length;
  const cannotAttend = rows.filter((row) => row[4] === "Не смогу").length;
  const drinkCounts = DRINK_OPTIONS.map((drink, drinkIndex) => {
    const columnIndex = 6 + drinkIndex;
    return [drink, rows.filter((row) => row[columnIndex] === "Да").length];
  });

  const summaryRows = [
    ["Метрика", "Значение"],
    ["Всего ответов", total],
    ["Будут", willAttend],
    ["Не смогут", cannotAttend],
    ["", ""],
    ["Алкоголь", "Количество"],
    ...drinkCounts,
    ["", ""],
    ["Обновлено", new Date()],
  ];

  summarySheet.clear();
  summarySheet.getRange(1, 1, summaryRows.length, 2).setValues(summaryRows);
  summarySheet.getRange("A1:B1").setFontWeight("bold").setBackground("#f2e6d8");
  summarySheet.getRange("A6:B6").setFontWeight("bold").setBackground("#f2e6d8");
  summarySheet.getRange("B:B").setHorizontalAlignment("center");
  summarySheet.getRange("B" + summaryRows.length).setNumberFormat("dd.MM.yyyy HH:mm");
  summarySheet.autoResizeColumns(1, 2);
}

function createJsonResponse_(data) {
  return ContentService
    .createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}
