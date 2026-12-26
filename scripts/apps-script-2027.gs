function getSecretToken() {
  return PropertiesService.getScriptProperties().getProperty("WEBHOOK_SECRET") || "";
}

function sortTransactions(sheet) {
  const lastRow = sheet.getLastRow();
  if (lastRow > 11) {
    sheet.getRange(11, 1, lastRow - 10, 8).sort({ column: 2, ascending: true });
  }
}

function addColorRules(cfRules, range, colorMap) {
  Object.entries(colorMap).forEach(([label, colors]) => {
    cfRules.push(
      SpreadsheetApp.newConditionalFormatRule()
        .whenTextEqualTo(label)
        .setBackground(colors.bg)
        .setFontColor(colors.fg)
        .setBold(true)
        .setRanges([range])
        .build()
    );
  });
}

function applyDropdownAndColors(sheet) {
  const channelRange = sheet.getRange("D11:D500");
  const categoryRange = sheet.getRange("E11:E500");
  const costCategoryRange = sheet.getRange("F11:F500");
  const reimburseRange = sheet.getRange("H11:H500");

  // 1. Dropdown Lists
  const channelColors = {
    "BCA":         { bg: "#DBEAFE", fg: "#1D4ED8" },
    "Mandiri":     { bg: "#FEF3C7", fg: "#B45309" },
    "Gopay":       { bg: "#E0F2FE", fg: "#0369A1" },
    "Cash":        { bg: "#D1FAE5", fg: "#047857" },
    "Jenius":      { bg: "#CFFAFE", fg: "#0E7490" },
    "ShopeePay":   { bg: "#FFEDD5", fg: "#C2410C" },
    "E-Money":     { bg: "#E2E8F0", fg: "#334155" },
    "e-money":     { bg: "#E2E8F0", fg: "#334155" },
    "DANA":        { bg: "#E0E7FF", fg: "#4338CA" },
    "OVO":         { bg: "#F3E8FF", fg: "#7E22CE" },
    "Credit Card": { bg: "#E4E4E7", fg: "#3F3F46" },
  };

  const categoryColors = {
    "Belanja":          { bg: "#D1FAE5", fg: "#047857" },
    "Bfast":            { bg: "#FEF3C7", fg: "#B45309" },
    "Lunch":            { bg: "#FFEDD5", fg: "#C2410C" },
    "Dinner":           { bg: "#E2E8F0", fg: "#334155" },
    "Jajan":            { bg: "#E0E7FF", fg: "#4338CA" },
    "Jajan Bagas":      { bg: "#EDE9FE", fg: "#6D28D9" },
    "Jajan Dean":       { bg: "#FCE7F3", fg: "#BE185D" },
    "Bensin":           { bg: "#FEE2E2", fg: "#B91C1C" },
    "Transport":        { bg: "#DBEAFE", fg: "#1D4ED8" },
    "Transport Bagas":  { bg: "#DBEAFE", fg: "#1E40AF" },
    "Transport Dean":   { bg: "#D1FAE5", fg: "#065F46" },
    "Laundry":          { bg: "#E0F2FE", fg: "#0369A1" },
    "Cicilan":          { bg: "#FCE7F3", fg: "#9D174D" },
    "WIFI":             { bg: "#CCFBF1", fg: "#0F766E" },
    "Gift":             { bg: "#FFE4E6", fg: "#BE123C" },
    "Household":        { bg: "#EDE9FE", fg: "#6D28D9" },
    "Tagihan Rumah":    { bg: "#FEF3C7", fg: "#92400E" },
    "Self-care":        { bg: "#FFE4E6", fg: "#BE123C" },
    "Travel":           { bg: "#CFFAFE", fg: "#0E7490" },
    "Pulsa":            { bg: "#E0E7FF", fg: "#4338CA" },
    "Self Development": { bg: "#F3E8FF", fg: "#7E22CE" },
    "Parkir":           { bg: "#F1F5F9", fg: "#475569" },
    "Bantu Keluarga":   { bg: "#FFE4E6", fg: "#9F1239" },
    "Others":           { bg: "#F1F5F9", fg: "#475569" },
  };

  const costCategoryColors = {
    "Fixed Cost":            { bg: "#DBEAFE", fg: "#1E40AF" },
    "Expense Cost":          { bg: "#FFEDD5", fg: "#C2410C" },
    "Urgent Cost":           { bg: "#FEE2E2", fg: "#B91C1C" },
    "Gift (Family)":         { bg: "#FCE7F3", fg: "#BE185D" },
    "Gift (Others)":         { bg: "#FFE4E6", fg: "#BE123C" },
    "Tabungan":              { bg: "#D1FAE5", fg: "#047857" },
    "Household Maintenance": { bg: "#EDE9FE", fg: "#6D28D9" },
    "Bonus Bagas":           { bg: "#FEF3C7", fg: "#B45309" },
  };

  const reimburseColors = {
    "Reimburse":  { bg: "#FEF3C7", fg: "#B45309" },
    "Transfered": { bg: "#D1FAE5", fg: "#047857" },
  };

  channelRange.setDataValidation(
    SpreadsheetApp.newDataValidation().requireValueInList(Object.keys(channelColors), true).setAllowInvalid(true).build()
  );
  categoryRange.setDataValidation(
    SpreadsheetApp.newDataValidation().requireValueInList(Object.keys(categoryColors), true).setAllowInvalid(true).build()
  );
  costCategoryRange.setDataValidation(
    SpreadsheetApp.newDataValidation().requireValueInList(Object.keys(costCategoryColors), true).setAllowInvalid(true).build()
  );
  reimburseRange.setDataValidation(
    SpreadsheetApp.newDataValidation().requireValueInList(Object.keys(reimburseColors), true).setAllowInvalid(true).build()
  );

  // 2. Apply Conditional Formatting Rules
  const cfRules = [];
  addColorRules(cfRules, channelRange, channelColors);
  addColorRules(cfRules, categoryRange, categoryColors);
  addColorRules(cfRules, costCategoryRange, costCategoryColors);
  addColorRules(cfRules, reimburseRange, reimburseColors);
  sheet.setConditionalFormatRules(cfRules);
}

// ===== Monthly Refill Dropdowns & Conditional Formatting =====
function applyRefillDropdownAndColors(sheet) {
  const statusRange = sheet.getRange("C3:C500");
  const priorityRange = sheet.getRange("D3:D500");

  const statusColors = {
    "Habis":            { bg: "#FEE2E2", fg: "#B91C1C" },
    "Available (≦50%)": { bg: "#FEF3C7", fg: "#B45309" },
    "Available (100%)": { bg: "#D1FAE5", fg: "#047857" },
  };

  const priorityColors = {
    "BUY":        { bg: "#1C1917", fg: "#FFFFFF" },
    "NEXT MONTH": { bg: "#F5F5F4", fg: "#57534E" },
  };

  statusRange.setDataValidation(
    SpreadsheetApp.newDataValidation().requireValueInList(Object.keys(statusColors), true).setAllowInvalid(true).build()
  );
  priorityRange.setDataValidation(
    SpreadsheetApp.newDataValidation().requireValueInList(Object.keys(priorityColors), true).setAllowInvalid(true).build()
  );

  const cfRules = [];
  addColorRules(cfRules, statusRange, statusColors);
  addColorRules(cfRules, priorityRange, priorityColors);
  sheet.setConditionalFormatRules(cfRules);
}

function findRefillRow(sheet, refillId, fallbackName) {
  const lastRow = sheet.getLastRow();
  if (lastRow < 3) return -1;
  const values = sheet.getRange(3, 1, lastRow - 2, 2).getValues();

  // 1. Primary match: refill_id in Column A
  if (refillId) {
    const idIdx = values.findIndex((r) => String(r[0]).trim() === String(refillId).trim());
    if (idIdx !== -1) return 3 + idIdx;
  }

  // 2. Fallback match: product_name in Column B (case-insensitive)
  if (fallbackName) {
    const targetName = String(fallbackName).trim().toLowerCase();
    const nameIdx = values.findIndex((r) => String(r[1]).trim().toLowerCase() === targetName);
    if (nameIdx !== -1) return 3 + nameIdx;
  }

  return -1;
}

function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents);
    const expectedSecret = getSecretToken();
    if (!expectedSecret || body.secret !== expectedSecret) {
      return jsonResponse({ ok: false, error: "Unauthorized" });
    }

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheets().find((s) => String(s.getSheetId()) === String(body.gid));
    if (!sheet) {
      return jsonResponse({ ok: false, error: `Sheet gid=${body.gid} not found` });
    }

    // ===== Authenticated Read Actions (supports Restricted sheets) =====
    if (body.action === "read_sheet") {
      if (sheet.getLastRow() === 0 || sheet.getLastColumn() === 0) {
        return jsonResponse({ ok: true, rows: [] });
      }
      return jsonResponse({ ok: true, rows: sheet.getDataRange().getDisplayValues() });
    }

    if (body.action === "read_cells") {
      const cells = Array.isArray(body.cells) ? body.cells : [];
      const values = {};
      cells.forEach((cell) => {
        if (typeof cell === "string" && cell.trim()) {
          values[cell.trim()] = sheet.getRange(cell.trim()).getDisplayValue();
        }
      });
      return jsonResponse({ ok: true, values });
    }

    // ===== Cycle Transaction Actions =====
    if (body.action === "setup_poc") {
      sheet.clear();
      sheet.getRange(1, 1, sheet.getMaxRows(), sheet.getMaxColumns()).clearDataValidations();

      // Row 1: Title
      sheet.getRange("B1").setValue(body.title || "Siklus 25 November - 24 Desember 2026");

      // Row 3-8: Control Panel (Opsi 1)
      sheet.getRange("B3:E3").setValues([["Control Panel", "Terpakai", "Budget", "Sisa"]]).setFontWeight("bold");
      const controls = [
        ["Jajan Bagas", body.budgets?.jajanBagas ?? 650000],
        ["Transport Bagas", "=E4"],
        ["Laundry", body.budgets?.laundry ?? 230000],
        ["Jajan Dean", body.budgets?.jajanDean ?? 658000],
        ["Transport Dean", body.budgets?.transportDean ?? 1000000],
      ];
      controls.forEach(([cat, budget], idx) => {
        const r = 4 + idx;
        sheet.getRange(`B${r}`).setValue(cat);
        sheet.getRange(`C${r}`).setFormula(`=SUMIF($E$11:$E, B${r}, $G$11:$G)`);
        if (typeof budget === "string" && budget.startsWith("=")) {
          sheet.getRange(`D${r}`).setFormula(budget);
        } else {
          sheet.getRange(`D${r}`).setValue(budget);
        }
        sheet.getRange(`E${r}`).setFormula(`=D${r}-C${r}`);
      });
      sheet.getRange("C4:E8").setNumberFormat('"Rp"#,##0');

      // Row 10: Transaction Header (A10:H10)
      sheet.getRange("A10:H10")
        .setValues([["tx_id", "Tanggal", "Keterangan", "Channel", "Category", "Cost Category", "Amount", "Reimburse"]])
        .setFontWeight("bold");

      // Freeze up to row 10 & hide column A (tx_id)
      sheet.setFrozenRows(10);
      sheet.hideColumns(1);

      // Dropdowns & Colors
      applyDropdownAndColors(sheet);

      // Rows 11+: Transactions
      const rows = body.rows || [];
      if (rows.length > 0) {
        sheet.getRange(11, 1, rows.length, 8).setValues(rows);
        sheet.getRange(11, 2, rows.length, 1).setNumberFormat("M/d/yyyy");
        sheet.getRange(11, 7, rows.length, 1).setNumberFormat("#,##0");
        sortTransactions(sheet);
      }

      return jsonResponse({ ok: true, inserted: rows.length });
    }

    if (body.action === "append_tx") {
      const nextRow = Math.max(11, sheet.getLastRow() + 1);
      sheet.getRange(nextRow, 1, 1, 8).setValues([body.row]);
      sheet.getRange(nextRow, 2).setNumberFormat("M/d/yyyy");
      sheet.getRange(nextRow, 7).setNumberFormat("#,##0");
      sortTransactions(sheet);
      return jsonResponse({ ok: true, row: nextRow });
    }

    if (body.action === "update_tx" || body.action === "delete_tx") {
      const lastRow = sheet.getLastRow();
      if (lastRow < 11) return jsonResponse({ ok: false, error: "No transaction rows" });
      const ids = sheet.getRange(11, 1, lastRow - 10, 1).getValues().flat();
      const idx = ids.indexOf(body.txId);
      if (idx === -1) return jsonResponse({ ok: false, error: "txId not found in sheet" });
      const targetRow = 11 + idx;

      if (body.action === "delete_tx") {
        sheet.deleteRow(targetRow);
      } else {
        sheet.getRange(targetRow, 1, 1, 8).setValues([body.row]);
        sheet.getRange(targetRow, 2).setNumberFormat("M/d/yyyy");
        sheet.getRange(targetRow, 7).setNumberFormat("#,##0");
        sortTransactions(sheet);
      }
      return jsonResponse({ ok: true, row: targetRow });
    }

    // ===== Monthly Refill Actions =====
    if (body.action === "refill_setup") {
      sheet.clear();
      sheet.getRange(1, 1, sheet.getMaxRows(), sheet.getMaxColumns()).clearDataValidations();

      // Row 1: Title & BUY summary formula
      sheet.getRange("B1").setValue("Monthly Refill").setFontWeight("bold");
      sheet.getRange("D1").setValue("Total Estimasi BUY").setFontWeight("bold");
      sheet.getRange("E1").setFormula('=SUMIF(D3:D, "BUY", E3:E)').setFontWeight("bold").setNumberFormat('"Rp"#,##0');

      // Row 2: Headers (A2:E2)
      sheet.getRange("A2:E2")
        .setValues([["refill_id", "Product Name", "Status", "Priority", "Estimation"]])
        .setFontWeight("bold");

      // Freeze header rows & hide Column A (refill_id)
      sheet.setFrozenRows(2);
      sheet.hideColumns(1);

      // Dropdowns & Conditional Formatting Colors
      applyRefillDropdownAndColors(sheet);

      // Rows 3+: Refill items
      const rows = body.rows || [];
      if (rows.length > 0) {
        sheet.getRange(3, 1, rows.length, 5).setValues(rows);
        sheet.getRange(3, 5, rows.length, 1).setNumberFormat('"Rp"#,##0');
      }

      return jsonResponse({ ok: true, inserted: rows.length });
    }

    if (body.action === "refill_append") {
      const nextRow = Math.max(3, sheet.getLastRow() + 1);
      sheet.getRange(nextRow, 1, 1, 5).setValues([body.row]);
      sheet.getRange(nextRow, 5).setNumberFormat('"Rp"#,##0');
      return jsonResponse({ ok: true, row: nextRow });
    }

    if (body.action === "refill_update") {
      const targetRow = findRefillRow(sheet, body.refillId, body.fallbackName);
      if (targetRow === -1) {
        // Append if not yet present in sheet so edits never silently vanish
        const nextRow = Math.max(3, sheet.getLastRow() + 1);
        sheet.getRange(nextRow, 1, 1, 5).setValues([body.row]);
        sheet.getRange(nextRow, 5).setNumberFormat('"Rp"#,##0');
        return jsonResponse({ ok: true, row: nextRow, appended: true });
      }
      sheet.getRange(targetRow, 1, 1, 5).setValues([body.row]);
      sheet.getRange(targetRow, 5).setNumberFormat('"Rp"#,##0');
      return jsonResponse({ ok: true, row: targetRow });
    }

    if (body.action === "refill_delete") {
      const targetRow = findRefillRow(sheet, body.refillId, body.fallbackName);
      if (targetRow === -1) {
        return jsonResponse({ ok: false, error: "refillId not found in sheet" });
      }
      sheet.deleteRow(targetRow);
      return jsonResponse({ ok: true, row: targetRow });
    }

    return jsonResponse({ ok: false, error: "Unknown action" });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err) });
  }
}

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
