// YouTube Studio's exported Geography table. No account, storage or network access.
const maxBytes = 2 * 1024 * 1024;
const regionHeaders = new Set(["geography", "country", "country/region", "countryorregion", "region", "countrycode", "지역", "국가", "국가/지역", "국가또는지역", "국가코드"]);
const viewHeaders = new Set(["views", "viewcount", "조회수"]);
const summaries = new Set(["", "total", "grandtotal", "all", "other", "others", "unknown", "unavailable", "zz", "합계", "총계", "총합", "총합계", "전체", "기타", "알수없음"]);
const compact = value => value.trim().toLowerCase().replace(/\s/g, "");

function* readRows(text, separator) {
  let record = [], field = "", quoted = false, closed = false;
  for (let i = 0; i <= text.length; i++) {
    const ch = text[i] ?? "\n";
    if (quoted) {
      if (ch !== '"') field += ch;
      else if (text[i + 1] === '"') { field += '"'; i++; }
      else { quoted = false; closed = true; }
    } else if (ch === separator || ch === "\r" || ch === "\n") {
      record.push(field.trim());
      if (record.length > 256) throw new Error("format");
      field = "";
      closed = false;
      if (ch !== separator) {
        if (record.some(Boolean)) yield record;
        record = [];
        if (ch === "\r" && text[i + 1] === "\n") i++;
      }
    } else if (ch === '"' && !field.trim() && !closed) {
      quoted = true;
      field = "";
    } else if (closed && ch.trim()) throw new Error("format");
    else field += ch;
  }
  if (quoted) throw new Error("format");
}

function columns(text) {
  // Some CSVs include report metadata before the header row.
  for (const separator of [",", ";", "\t"]) {
    let n = 0;
    const rows = readRows(text, separator);
    try {
      while (n++ < 20) {
        const header = rows.next().value?.map(compact);
        if (!header) break;
        const region = header.findIndex(k => regionHeaders.has(k));
        const views = header.findIndex(k => viewHeaders.has(k));
        if (region >= 0 && views >= 0) return { rows, region, views, width: header.length };
      }
    } catch {
      // Quoted headers parsed with a different delimiter may be invalid.
    }
  }
  throw new Error("header");
}

export function parseGeoCSV(text) {
  if (text.length > maxBytes) throw new Error("size");
  if (/[\0\uFFFD]/.test(text)) throw new Error("format");
  const { rows, region, views, width } = columns(text.replace(/^\uFEFF/, ""));
  const totals = new Map();
  for (const row of rows) {
    const label = row[region] || "";
    if (summaries.has(compact(label))) continue;
    if (label.length > 100 || row.length !== width) throw new Error("format");
    const raw = row[views];
    if (/^(?:[-–—]+|N\/A|<\s*\d+)?$/i.test(raw)) continue;
    if (!/^(?:\d+|\d{1,3}(?:[, \u00A0\u202F]\d{3})+)(?:\.0+)?$/.test(raw)) {
      throw new Error("count");
    }
    const key = /^[a-z]{2}$/i.test(label) ? label.toUpperCase() : label;
    const count = (totals.get(key) || 0) + Number(raw.replace(/[, \u00A0\u202F]/g, ""));
    if (!Number.isSafeInteger(count)) throw new Error("count");
    totals.set(key, count);
    if (totals.size > 512) throw new Error("format");
  }
  if (!totals.size) throw new Error("empty");
  return Array.from(totals, ([region, views]) => ({ region, views }))
    .sort((a, b) => b.views - a.views);
}

const styles = `
.kmg-card{background:#fff;color:#152a40;border:1px solid #dbe6e5;border-radius:16px;padding:clamp(16px,3vw,26px);font:400 14px/1.6 system-ui,sans-serif;overflow-wrap:anywhere;min-width:0;text-align:left}
.kmg-card *{box-sizing:border-box}
.kmg-card .kmg-line{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px}
.kmg-card .kmg-title{font:700 19px/1.4 system-ui,sans-serif;letter-spacing:-.03em;margin:0;color:#152a40}
.kmg-card .kmg-note{font-size:13px;color:#455d71;margin:10px 0 0;word-break:keep-all}
.kmg-card .kmg-private{color:#087969;font-weight:650}
.kmg-card .kmg-cta{display:flex;gap:10px;flex-wrap:wrap}
.kmg-card .kmg-btn{border-radius:9px;background:#087969;border:1px solid #087969;color:white;padding:9px 15px;cursor:pointer;font:600 14px/1.5 system-ui,sans-serif}
.kmg-card .kmg-secondary{background:#fff;color:#087969;border-color:#a5cfc7}
.kmg-card .kmg-btn:focus-visible{outline:3px solid #2f659e;outline-offset:3px}
.kmg-card .kmg-btn:hover{background:#086256;color:white}
.kmg-card .kmg-status:not(:empty){margin-top:15px;font-weight:650}
.kmg-card .kmg-error{color:#a52a2a}
.kmg-card [hidden]{display:none!important}
.kmg-card .kmg-table{display:table;table-layout:fixed;width:100%;min-width:0;margin:12px 0;border-collapse:collapse;white-space:normal;background:#fff}
.kmg-card .kmg-table th,.kmg-card .kmg-table td{padding:9px 0;border:none;border-bottom:1px solid #e3eceb;color:#152a40;font:500 14px/1.45 system-ui,sans-serif;text-align:left;text-overflow:clip;white-space:normal;background:#fff}
.kmg-card .kmg-table th{font-size:12px;font-weight:700;color:#455d71}
.kmg-card .kmg-table :is(th,td):first-child{width:12%}
.kmg-card .kmg-table :is(th,td):last-child{width:31%;text-align:right;font-variant-numeric:tabular-nums}
.kmg-card .kmg-bar{display:block;overflow:hidden;height:6px;border-radius:5px;background:#e3f2ef;margin:5px 0 1px}
.kmg-card .kmg-fill{height:100%;display:block;background:#087969;border-radius:5px}
@media(max-width:480px){.kmg-card .kmg-line{align-items:flex-start;flex-direction:column}.kmg-card .kmg-table :is(th,td):last-child{width:35%}}
`;

export function mountGeo(element, ko) {
  const doc = element.ownerDocument;
  const t = (kr, en) => ko ? kr : en;
  const locale = t("ko-KR", "en-US");
  const names = Intl.DisplayNames && new Intl.DisplayNames(locale, { type: "region" });
  const fmt = new Intl.NumberFormat(locale);
  const add = (host, name, cls, value) => {
    const node = doc.createElement(name);
    if (cls) node.className = cls;
    if (value !== undefined) node.textContent = value;
    host.append(node);
    return node;
  };
  const button = (host, label, secondary = false) => {
    const node = add(host, "button", "kmg-btn" + (secondary ? " kmg-secondary" : ""), label);
    node.type = "button";
    return node;
  };
  const errors = {
    header: t("‘지역’과 ‘조회수’ 열이 있는 표 데이터 CSV를 선택하세요.", "Choose a table CSV with Geography and Views columns."),
    count: t("조회수에 숫자가 아닌 값이 있습니다. 원본 CSV를 확인하세요.", "Invalid view count. Check the original CSV."),
    format: t("CSV 형식을 확인하세요. 압축 파일은 풀고 UTF-8 형식의 표 데이터 CSV를 선택하세요.", "Check the CSV format. Unzip the export and choose a UTF-8 table CSV."),
    size: t("파일이 너무 큽니다. 2MB 이하의 CSV를 선택하세요.", "Choose a CSV up to 2 MB."),
    empty: t("집계할 수 있는 지역별 조회수가 없습니다.", "There are no reported regional views to display.")
  };
  element.replaceChildren();
  const card = add(element, "section", "kmg-card");
  card.lang = locale;
  add(card, "style", "", styles);
  const head = add(card, "div", "kmg-line");
  add(head, "h3", "kmg-title", t("내 영상의 국가별 조회수", "Views by country for your videos"));
  const controls = add(head, "div", "kmg-cta");
  const input = add(controls, "input");
  input.type = "file";
  input.accept = ".csv,text/csv";
  input.hidden = true;
  const selectText = t("CSV 선택", "Choose CSV");
  const choose = button(controls, selectText);
  const clear = button(controls, t("지우기", "Clear"), true);
  clear.hidden = true;
  add(card, "p", "kmg-note", t(
    "YouTube Studio의 분석 탭에서 고급 모드를 열고 내 영상과 기간을 선택하세요. ‘지역’ 보고서를 CSV로 내보낸 뒤 압축을 풀고 ‘표 데이터’ 파일을 선택하세요.",
    "In YouTube Studio, open Analytics → Advanced mode. Select your video and date range, export Geography as CSV, unzip it and choose the Table data file."
  ));
  add(card, "p", "kmg-note kmg-private", t(
    "파일은 이 브라우저에서만 읽습니다. 서버에 전송하거나 저장하지 않습니다.",
    "Processed in this browser only. Your file is never uploaded or saved."
  ));
  const status = add(card, "div", "kmg-status");
  status.setAttribute("role", "status");
  const results = add(card, "div");
  let request = 0;

  function display(rows) {
    const diagnostic = t("개 국가·지역", " countries and regions");
    status.textContent = t("선택한 기간의 조회수 · ", "Views for the selected period · ") +
      fmt.format(rows.length) + (ko || rows.length !== 1 ? diagnostic : " country or region");
    const table = add(results, "table", "kmg-table");
    table.setAttribute("aria-label", t("국가별 조회수 순위", "Countries ranked by views"));
    const headings = add(add(table, "thead"), "tr");
    for (const title of [t("순위", "#"), t("국가·지역", "Country or region"), t("조회수", "Views")]) {
      add(headings, "th", "", title).scope = "col";
    }
    const tbody = add(table, "tbody");
    const maximum = rows[0].views;
    let rank = 0;
    rows.forEach(({ region, views }, i) => {
      if (i === 0 || rows[i - 1].views !== views) rank = i + 1;
      const tr = add(tbody, "tr");
      tr.hidden = i >= 10;
      add(tr, "td", "", rank);
      const country = names && /^[A-Z]{2}$/.test(region) ? names.of(region) || region : region;
      const cell = add(tr, "td", "", country);
      const bar = add(cell, "span", "kmg-bar");
      bar.setAttribute("aria-hidden", "true");
      add(bar, "span", "kmg-fill").style.width = (maximum ? views / maximum * 100 : 0) + "%";
      add(tr, "td", "", fmt.format(views));
    });
    if (rows.length > 10) {
      const more = t(`나머지 ${rows.length - 10}개 보기`, `Show ${rows.length - 10} more`);
      const toggle = button(results, more, true);
      toggle.setAttribute("aria-expanded", "false");
      toggle.onclick = () => {
        const expand = toggle.getAttribute("aria-expanded") === "false";
        for (let i = 10; i < tbody.rows.length; i++) tbody.rows[i].hidden = !expand;
        toggle.textContent = expand ? t("상위 10개만 보기", "Show top 10") : more;
        toggle.setAttribute("aria-expanded", String(expand));
      };
    }
    add(results, "p", "kmg-note", t(
      "막대 길이는 조회수가 가장 많은 지역을 기준으로 표시합니다. 합계, 기타, 비공개 항목은 제외합니다.",
      "Bars are relative to the highest view count. Totals, other and undisclosed entries are excluded."
    ));
  }

  choose.onclick = () => input.click();
  clear.onclick = () => {
    request++;
    input.value = "";
    results.replaceChildren();
    status.textContent = "";
    clear.hidden = true;
    choose.textContent = selectText;
    choose.focus();
  };
  input.onchange = async () => {
    const file = input.files?.[0];
    if (!file) return;
    const current = ++request;
    input.value = "";
    results.replaceChildren();
    clear.hidden = false;
    choose.textContent = t("다른 CSV 선택", "Choose another CSV");
    status.className = "kmg-status";
    status.textContent = t("파일을 읽고 있습니다.", "Reading CSV…");
    try {
      if (file.size > maxBytes) throw new Error("size");
      if (!/\.csv$/i.test(file.name)) throw new Error("format");
      const text = await file.text();
      if (request === current) display(parseGeoCSV(text));
    } catch (error) {
      if (request !== current) return;
      results.replaceChildren();
      status.className = "kmg-status kmg-error";
      status.textContent = Object.hasOwn(errors, error.message) ? errors[error.message] : errors.format;
    }
  };
}
