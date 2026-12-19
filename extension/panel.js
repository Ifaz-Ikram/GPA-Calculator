// Draws the planner above the results table. The university's own table is never changed.

const PANEL_CSS = `
  :host { all: initial; display: block; max-width: 760px; margin: 0 0 20px; }
  * { box-sizing: border-box; }
  .panel { background: #fff; border: 1px solid #9aa7b1; color: #17202a; font: 13px/1.45 Arial, Helvetica, sans-serif; padding: 14px; }
  header { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 10px; margin-bottom: 12px; }
  h2 { font-size: 17px; margin: 0; }
  p, ul { margin: 0 0 8px; }
  .muted { color: #5b6773; }
  .bad { color: #c5221f; }
  .good { color: #0b6b3a; font-weight: 700; }
  .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 10px; margin-bottom: 12px; }
  .stat { border: 1px solid #c9d2d9; padding: 8px 10px; }
  .stat span, label.field { color: #5b6773; display: block; font-size: 12px; }
  .stat strong { font-size: 22px; }
  input, select, button { background: #fff; border: 1px solid #9aa7b1; color: #17202a; font: inherit; min-height: 30px; padding: 3px 6px; }
  .field input { display: block; margin-top: 4px; width: 100%; }
  .check { display: flex; align-items: center; gap: 6px; margin-bottom: 12px; }
  .check input { min-height: 0; }
  button { cursor: pointer; padding: 3px 12px; }
  :focus-visible { outline: 2px solid #126a8f; outline-offset: 1px; }
  details { border-top: 1px solid #c9d2d9; padding-top: 10px; margin-top: 10px; }
  summary { cursor: pointer; font-weight: 700; }
  details > :not(summary) { margin-top: 10px; }
  .scroll { overflow-x: auto; }
  table { border-collapse: collapse; color: inherit; font: inherit; width: 100%; }
  th, td { border: 1px solid #c9d2d9; padding: 4px 6px; text-align: left; }
  th { background: #c6e0f0; }
  .changed { background: #fff4ce; }
  .scale { display: grid; grid-template-columns: repeat(auto-fill, minmax(120px, 1fr)); gap: 8px; }
  .scale label { align-items: center; display: flex; gap: 6px; justify-content: space-between; }
  .scale input { width: 68px; }
`;

const storage = (globalThis.browser ?? globalThis.chrome).storage.local;

// Builds elements with text nodes only, so page text is never treated as HTML.
function h(tag, props = {}, ...children) {
  const element = Object.assign(document.createElement(tag), props);
  element.append(...children.flat().filter((child) => child != null));
  return element;
}

const fixed = (value, digits = 2) => (Number.isFinite(value) ? value.toFixed(digits) : "-");
const stat = (label, value) => h("div", { className: "stat" }, h("span", {}, label), h("strong", {}, value));

async function startPanel() {
  const results = parseResults(document);
  if (!results) return;

  const { semesters } = results;
  const modules = semesters.flatMap((semester) => semester.modules);
  const whatIfKey = `whatIf:${results.registration}`;
  const stored = await storage.get(["settings", whatIfKey]);
  const settings = { target: "", degreeCredits: "", countProvisional: true, scale: DEFAULT_SCALE, ...stored.settings };
  // Browser storage sorts keys alphabetically, so put the grades back in order.
  settings.scale = Object.fromEntries([...new Set([...Object.keys(DEFAULT_SCALE), ...Object.keys(settings.scale)])]
    .filter((grade) => settings.scale[grade] !== undefined)
    .map((grade) => [grade, settings.scale[grade]]));

  // A what-if grade is dropped once the official grade it replaced has changed.
  const idOf = new Map(semesters.flatMap((semester) =>
    semester.modules.map((module) => [module, `${semester.name}|${module.code}`])));
  const whatIf = new Map();
  for (const module of modules) {
    const saved = stored[whatIfKey]?.[idOf.get(module)];
    if (saved && saved.from === module.grade) whatIf.set(module, saved.to);
  }

  const saveSettings = () => storage.set({ settings });
  const saveWhatIf = () => storage.set({
    [whatIfKey]: Object.fromEntries([...whatIf].map(([module, to]) => [idOf.get(module), { from: module.grade, to }]))
  });

  const gradeOf = (module) => {
    if (whatIf.has(module)) return whatIf.get(module);
    return module.provisional && !settings.countProvisional ? "Pending" : module.grade;
  };

  const summary = h("div", { className: "grid" });
  const notices = h("div");
  const plan = h("div");
  plan.setAttribute("aria-live", "polite");
  const moduleTables = h("div");
  const scaleGrid = h("div", { className: "scale" });

  function update() {
    const { scale } = settings;
    const attempts = latestAttempts(semesters, gradeOf, scale);
    const total = totalFor(attempts, gradeOf, scale);
    summary.replaceChildren(
      stat(whatIf.size ? "CGPA with your changes" : "CGPA", fixed(total.gpa)),
      stat("GPA credits counted", fixed(total.credits, 1)),
      stat("Modules not counted yet", String(attempts.filter((module) =>
        module.gpaCredits > 0 && scale[gradeOf(module)] === undefined).length))
    );
    notices.replaceChildren(...buildNotices(attempts));
    plan.replaceChildren(...buildPlan(attempts, total));
    for (const refresh of refreshers) refresh();
  }

  function buildNotices(attempts) {
    const { scale } = settings;
    const messages = [];
    if (whatIf.size) messages.push(`${whatIf.size} grade(s) changed by you. These are not your official results.`);

    const unknown = new Set(modules.map((module) => module.grade)
      .filter((grade) => scale[grade] === undefined && !NOT_GRADED.test(grade)));
    if (unknown.size) messages.push(`No grade points set for: ${[...unknown].join(", ")}. Add them under "Grade points".`);

    for (const semester of semesters) {
      if (semester.officialSgpa === null) continue;
      const { gpa } = totalFor(semester.modules, (module) => module.grade, scale);
      if (gpa === null || Math.abs(gpa - semester.officialSgpa) > 0.0051) {
        messages.push(`${semester.name}: LearnOrg shows SGPA ${fixed(semester.officialSgpa)} but these grade points give ${fixed(gpa)}.`);
      }
    }
    if (attempts.length < modules.length) messages.push("Repeated modules are counted once, using the latest graded attempt.");
    return messages.map((message) => h("p", { className: "bad" }, message));
  }

  function buildPlan(attempts, total) {
    const target = Number.parseFloat(settings.target);
    const degreeCredits = Number.parseFloat(settings.degreeCredits);
    const best = Math.max(...Object.values(settings.scale));
    if (!(target >= 0 && target <= best) || !(degreeCredits > 0)) {
      return [h("p", { className: "muted" }, `Enter a target from 0 to ${best} and your degree's total credits to see what you need.`)];
    }

    const nonGpaCredits = attempts.reduce((sum, module) => sum + module.nonGpaCredits, 0);
    const result = makePlan(total, nonGpaCredits, target, degreeCredits, settings.scale);
    if (result.remaining <= 0) {
      return [h("p", {}, `No GPA credits remain: your graded modules already cover the ${result.gpaCredits} GPA credits in this total.`)];
    }

    // Round the needed average up so that the figure shown is always enough.
    const needed = Math.max(0, Math.ceil(result.needed * 100 - 1e-9) / 100);
    const nodes = [h("div", { className: "grid" },
      stat("Average needed", result.possible ? fixed(needed) : "-"),
      stat("GPA credits left", fixed(result.remaining, 1)),
      stat("Highest possible CGPA", fixed(result.highest)))];

    if (!result.possible) {
      nodes.push(h("p", { className: "bad" }, `${fixed(target)} is out of reach with this credit total, even with top grades in everything left.`));
    } else if (result.needed <= 0) {
      nodes.push(h("p", { className: "good" }, `You will finish at ${fixed(target)} or above whatever you get in the remaining credits.`));
    } else {
      nodes.push(
        h("p", { className: "good" }, `${fixed(target)} is possible.`),
        h("p", {}, "With top grades in everything else, you can afford one of these:"),
        h("ul", {}, result.allowance.map(({ grade, credits }) =>
          h("li", {}, h("strong", {}, grade), ` in up to ${credits} credits`))));
    }
    nodes.push(h("p", { className: "muted" }, `Your total includes ${nonGpaCredits} non-GPA credits listed on this page. Ungraded modules count as credits left.`));
    return nodes;
  }

  let refreshers = [];
  function buildModuleTables() {
    refreshers = [];
    moduleTables.replaceChildren(...semesters.map((semester) => {
      const sgpa = h("strong");
      refreshers.push(() => {
        sgpa.textContent = `SGPA ${fixed(totalFor(semester.modules, gradeOf, settings.scale).gpa)}`;
      });

      const rows = semester.modules.map((module) => {
        const official = module.grade + (module.provisional ? " (Provisional)" : "");
        const others = Object.keys(settings.scale).filter((grade) => grade !== module.grade);
        const select = h("select", {},
          h("option", { value: "" }, official),
          others.map((grade) => h("option", { value: grade }, grade)));
        select.setAttribute("aria-label", `Grade for ${module.code}`);
        select.addEventListener("change", () => {
          if (select.value) whatIf.set(module, select.value);
          else whatIf.delete(module);
          saveWhatIf();
          update();
        });
        const row = h("tr", {},
          h("td", {}, module.code),
          h("td", {}, module.title),
          h("td", {}, module.gpaCredits ? fixed(module.gpaCredits, 1) : `${fixed(module.nonGpaCredits, 1)} (non-GPA)`),
          h("td", {}, select));
        refreshers.push(() => {
          select.value = whatIf.get(module) ?? "";
          row.className = whatIf.has(module) ? "changed" : "";
        });
        return row;
      });

      return h("div", { className: "scroll" },
        h("p", {}, `${semester.name} · `, sgpa),
        h("table", {},
          h("thead", {}, h("tr", {}, ["Code", "Module", "Credits", "Grade"].map((name) => h("th", {}, name)))),
          h("tbody", {}, rows)));
    }));
  }

  function buildScale() {
    const extra = modules.map((module) => module.grade).filter((grade) => !NOT_GRADED.test(grade));
    const grades = new Set([...Object.keys(DEFAULT_SCALE), ...Object.keys(settings.scale), ...extra]);
    scaleGrid.replaceChildren(...[...grades].map((grade) => {
      const input = h("input", { type: "number", min: "0", step: "0.1", value: settings.scale[grade] ?? "" });
      input.addEventListener("change", () => {
        const others = Object.keys(settings.scale).filter((name) => name !== grade);
        if (input.valueAsNumber >= 0) settings.scale[grade] = input.valueAsNumber;
        else if (others.length) delete settings.scale[grade];
        for (const [module, to] of whatIf) if (settings.scale[to] === undefined) whatIf.delete(module);
        saveSettings();
        saveWhatIf();
        buildModuleTables();
        update();
      });
      return h("label", {}, grade, input);
    }));
  }

  const settingField = (label, name, props) => {
    const input = h("input", { type: "number", min: "0", value: settings[name], ...props });
    input.addEventListener("input", () => {
      settings[name] = input.value;
      saveSettings();
      update();
    });
    return h("label", { className: "field" }, label, input);
  };

  const provisional = h("input", { type: "checkbox", checked: settings.countProvisional });
  provisional.addEventListener("change", () => {
    settings.countProvisional = provisional.checked;
    saveSettings();
    update();
  });

  const undoGrades = h("button", { type: "button" }, "Undo all grade changes");
  undoGrades.addEventListener("click", () => {
    whatIf.clear();
    saveWhatIf();
    update();
  });

  const resetScale = h("button", { type: "button" }, "Restore default grade points");
  resetScale.addEventListener("click", () => {
    settings.scale = { ...DEFAULT_SCALE };
    for (const [module, to] of whatIf) if (settings.scale[to] === undefined) whatIf.delete(module);
    saveSettings();
    saveWhatIf();
    buildScale();
    buildModuleTables();
    update();
  });

  const hasProvisional = modules.some((module) => module.provisional);
  const panel = h("section", { className: "panel" },
    h("header", {}, h("h2", {}, "UOM CGPA Calculator"), h("span", { className: "muted" }, "Unofficial estimate from the results below")),
    summary,
    hasProvisional ? h("label", { className: "check" }, provisional, "Count provisional grades") : null,
    notices,
    h("div", { className: "grid" },
      settingField("Target CGPA", "target", { step: "0.01" }),
      settingField("Total degree credits (including non-GPA)", "degreeCredits", { step: "0.5" })),
    plan,
    h("details", {}, h("summary", {}, "Try different grades"), moduleTables, undoGrades),
    h("details", {}, h("summary", {}, "Grade points"),
      h("p", { className: "muted" }, "LearnOrg does not list grade points. Change these if your programme uses others; leave one blank to exclude that grade."),
      scaleGrid, resetScale));

  buildScale();
  buildModuleTables();
  update();

  const host = h("div", { id: "uom-cgpa-calculator" });
  host.attachShadow({ mode: "open" }).append(h("style", {}, PANEL_CSS), panel);
  results.table.before(host);
}

startPanel().catch((error) => console.error("UOM CGPA Calculator:", error));
