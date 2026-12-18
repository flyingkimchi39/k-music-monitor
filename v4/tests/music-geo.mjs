import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { parseGeoCSV } from "../public/monitor/geo.mjs";

test("Korean table with BOM, grouped counts, suppressed rows and totals", () => {
  const csv = '\uFEFF지역,조회수,기타\r\n합계,2000,\r\nJP,0,\r\nKR,"1,234",\r\n미국,321,\r\n기타,89,\r\nHK,—,\r\n';
  assert.deepEqual(parseGeoCSV(csv), [
    { region: "KR", views: 1234 }, { region: "미국", views: 321 }, { region: "JP", views: 0 },
  ]);
});

test("English CSV exports, quotes, grouped regions and reordered columns", () => {
  const csv = 'Report\n"Views","Geography",Note\n18,GB,"a ""quote"""\n22,CA,"x\ny"\n12,gb,\n52,Total,';
  assert.deepEqual(parseGeoCSV(csv), [{ region: "GB", views: 30 }, { region: "CA", views: 22 }]);
  assert.equal(parseGeoCSV("Country/Region;Views\nCA;1 234")[0].views, 1234);
  assert.equal(parseGeoCSV("국가 또는 지역\t조회 수\nKR\t23")[0].views, 23);
  const twelve = Array.from({ length: 12 }, (_, i) => "Area " + i + "," + i);
  assert.deepEqual(parseGeoCSV("Geography,Views\n" + twelve.join("\n")).map(x => x.views),
    [11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]);
});

test("reject unparseable counts and unrelated exports", () => {
  for (const value of ["1.2", "-3", "12%", "NaN", "9e10", '"2,34"', "9007199254740992"]) {
    assert.throws(() => parseGeoCSV("Geography,Views\nKR," + value), /count/);
  }
  assert.throws(() => parseGeoCSV("Title,Views\nClip,88"), /header/);
  assert.throws(() => parseGeoCSV('Geography,Views\n"KR,80'), /format/);
  assert.throws(() => parseGeoCSV("Geography,Views\nKR,3,500"), /format/);
  assert.throws(() => parseGeoCSV("Geography,Views\nTotal,120\nKR,<10"), /empty/);
  assert.throws(() => parseGeoCSV("a".repeat(2 * 1024 * 1024 + 1)), /size/);
});

test("module has no HTML injection, network requests or persisted files", () => {
  const code = readFileSync(new URL("../public/monitor/geo.mjs", import.meta.url), "utf8");
  assert.doesNotMatch(code, /innerHTML|insertAdjacentHTML|document\.write|fetch\(|XMLHttpRequest|sendBeacon|localStorage|sessionStorage|indexedDB/);
  assert.equal(parseGeoCSV('Geography,Views\n<img src=x>,7')[0].region, "<img src=x>");
});
