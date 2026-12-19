// Reads the results page and does the GPA arithmetic. Nothing here touches the page.

// The results page does not publish grade points, so these are only the starting
// values. They can be edited in the panel.
const DEFAULT_SCALE = {
  "A+": 4.0, A: 4.0, "A-": 3.7,
  "B+": 3.3, B: 3.0, "B-": 2.7,
  "C+": 2.3, C: 2.0, "C-": 1.7,
  D: 1.0, F: 0.0, "I-we": 0.0, "I-ca": 0.0
};

// Grades that are meant to have no points, so they need no warning.
const NOT_GRADED = /^(pending|n|w|-|)$/i;

const cellText = (cell) => cell.textContent.replace(/\s+/g, " ").trim();
const toNumber = (text) => Number.parseFloat(text) || 0;

// Maps column names to positions using the two header rows, where the second row
// splits the "Credits" column into "GPA" and "Non GPA".
function readColumns(headerRow, subHeaderRow) {
  const subHeaders = [...(subHeaderRow?.cells ?? [])].map(cellText);
  const names = [];
  for (const cell of headerRow.cells) {
    if (cell.colSpan > 1) names.push(...subHeaders.splice(0, cell.colSpan));
    else names.push(cellText(cell));
  }
  const find = (pattern) => names.findIndex((name) => pattern.test(name));
  return {
    code: find(/code/i),
    title: find(/title/i),
    grade: find(/grade/i),
    gpa: find(/^gpa/i),
    nonGpa: find(/^non.?gpa/i)
  };
}

function parseTable(table) {
  const semesters = [];
  const rows = [...table.rows];
  let heading = "";
  let columns = null;

  for (let i = 0; i < rows.length; i++) {
    const cells = [...rows[i].cells];
    if (cells.length === 0) continue;
    const first = cellText(cells[0]);

    if (cells.length === 1) {
      const sgpa = first.match(/SGPA\s*:\s*([\d.]+)?/i);
      if (!sgpa) heading = first;
      else if (semesters.length) semesters.at(-1).officialSgpa = sgpa[1] ? Number(sgpa[1]) : null;
    } else if (/^module code$/i.test(first)) {
      columns = readColumns(rows[i], rows[i + 1]);
      semesters.push({ name: heading, officialSgpa: null, modules: [] });
      i++;
    } else if (columns && cells.length > Math.max(...Object.values(columns))) {
      const read = (name) => (columns[name] < 0 ? "" : cellText(cells[columns[name]]));
      const [, grade, note] = read("grade").match(/^(.*?)\s*(?:\((.*)\))?$/);
      semesters.at(-1).modules.push({
        code: read("code"),
        title: read("title"),
        grade,
        provisional: /provisional/i.test(note ?? ""),
        gpaCredits: toNumber(read("gpa")),
        nonGpaCredits: toNumber(read("nonGpa"))
      });
    }
  }

  return semesters.filter((semester) => semester.modules.length > 0);
}

// Returns null when the page has no results table.
function parseResults(doc) {
  // table.rows ignores nested tables, so the page's layout tables never match.
  const tables = [...doc.querySelectorAll("table")].filter((table) =>
    [...table.rows].some((row) => row.cells.length > 1 && /^module code$/i.test(cellText(row.cells[0]))));
  const semesters = tables.flatMap(parseTable);
  if (semesters.length === 0) return null;

  const label = [...doc.querySelectorAll("td")].find((cell) => /^registration number$/i.test(cellText(cell)));
  return {
    table: tables[0],
    registration: label ? cellText(label.parentElement.cells[label.parentElement.cells.length - 1]) : "",
    semesters
  };
}

function round2(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

// gradeOf(module) gives the grade to use, so what-if grades can replace real ones.
function totalFor(modules, gradeOf, scale) {
  let points = 0;
  let credits = 0;
  for (const module of modules) {
    const point = scale[gradeOf(module)];
    if (!(module.gpaCredits > 0) || point === undefined) continue;
    points += module.gpaCredits * point;
    credits += module.gpaCredits;
  }
  return { points, credits, gpa: credits > 0 ? round2(points / credits) : null };
}

// A module listed more than once counts once: the latest graded attempt, or the
// latest attempt if none is graded.
function latestAttempts(semesters, gradeOf, scale) {
  const byCode = new Map();
  for (const module of semesters.flatMap((semester) => semester.modules)) {
    const graded = scale[gradeOf(module)] !== undefined;
    if (graded || !byCode.has(module.code) || scale[gradeOf(byCode.get(module.code))] === undefined) {
      byCode.set(module.code, module);
    }
  }
  return [...byCode.values()];
}

function makePlan({ points, credits }, nonGpaCredits, target, degreeCredits, scale) {
  const best = Math.max(...Object.values(scale));
  const gpaCredits = degreeCredits - nonGpaCredits;
  const remaining = gpaCredits - credits;
  if (remaining <= 0) return { gpaCredits, remaining };

  const highest = (points + remaining * best) / gpaCredits;
  const spare = (highest - target) * gpaCredits;
  const lower = [...new Set(Object.values(scale))].filter((point) => point < best).sort((a, b) => b - a);
  return {
    best,
    gpaCredits,
    remaining,
    highest,
    needed: (target * gpaCredits - points) / remaining,
    possible: spare >= -1e-9,
    allowance: lower.slice(0, 3).map((point) => ({
      grade: Object.keys(scale).filter((grade) => scale[grade] === point).join(" / "),
      credits: Math.max(0, Math.min(remaining, Math.floor(spare / (best - point) + 1e-9)))
    }))
  };
}
