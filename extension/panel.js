// Draws the calculator in a panel fixed to the right of the window, so it stays in
// view while the page scrolls. The university's own page content is never changed.

const PANEL_CSS = `
  :host { all: initial; color-scheme: light; }
  * { box-sizing: border-box; }
  [hidden] { display: none !important; }
  .panel, .launcher {
    --navy: #003c78; --navy-deep: #002c5a; --sky: #8fd0f5; --tint: #eaf3fa;
    --ink: #14263a; --muted: #55677a; --line: #d9e2ea;
    font: 14px/1.45 system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif;
    position: fixed; right: 16px; z-index: 2147483647;
  }
  .panel {
    top: var(--top, 16px); width: min(400px, calc(100vw - 32px)); max-height: calc(100vh - var(--top, 16px) - 16px);
    display: flex; flex-direction: column; overflow: hidden;
    background: #fff; color: var(--ink); border-radius: 14px;
    box-shadow: 0 0 0 1px rgba(0, 44, 90, .1), 0 16px 40px -8px rgba(0, 44, 90, .35);
    animation: enter .18s ease-out;
  }
  @keyframes enter { from { opacity: 0; transform: translateX(16px); } }
  p, h2, ul { margin: 0; padding: 0; }
  ul { list-style: none; }
  button, input, select { font: inherit; color: inherit; }
  button { cursor: pointer; }
  :focus-visible { outline: 2px solid #1479c9; outline-offset: 2px; }
  .muted { color: var(--muted); font-size: 12.5px; }

  .hero { background: var(--navy); color: #fff; flex: none; padding: 12px 18px 16px; }
  .hero :focus-visible { outline-color: #fff; }
  .bar { display: flex; align-items: center; justify-content: space-between; }
  h2 { font-size: 14px; font-weight: 600; }
  .close { background: transparent; border: 0; border-radius: 8px; display: grid; place-items: center; width: 32px; height: 32px; margin-right: -8px; }
  .close:hover { background: rgba(255, 255, 255, .16); }
  .close svg { width: 16px; height: 16px; }
  .score { display: flex; align-items: flex-end; justify-content: space-between; gap: 16px; }
  .score > strong { font-size: 52px; font-weight: 700; letter-spacing: -.03em; line-height: 1.05; font-variant-numeric: tabular-nums; }
  .facts { color: #d5e5f3; font-size: 12.5px; padding-bottom: 5px; text-align: right; }
  .track { background: rgba(255, 255, 255, .2); border-radius: 4px; height: 6px; margin-top: 12px; position: relative; }
  .fill { background: var(--sky); border-radius: 4px; height: 100%; transition: width .25s ease-out; }
  .mark { background: #fff; border-radius: 2px; box-shadow: 0 0 0 2px var(--navy); height: 14px; margin-left: -1.5px; position: absolute; top: -4px; width: 3px; }
  .legend { color: #d5e5f3; display: flex; font-size: 12px; justify-content: space-between; margin-top: 7px; }
  .edited { background: #ffe9ad; border-radius: 8px; color: #4a3500; font-size: 12.5px; margin-top: 12px; padding: 7px 10px; }

  .tabs { border-bottom: 1px solid var(--line); display: flex; flex: none; padding: 0 10px; }
  .tabs button { background: none; border: 0; border-bottom: 3px solid transparent; color: var(--muted); flex: 1; font-weight: 600; padding: 11px 4px 8px; }
  .tabs button:hover { color: var(--navy); }
  .tabs button:focus-visible { outline-offset: -3px; }
  .tabs [aria-selected="true"] { border-color: var(--navy); color: var(--navy); }
  .body { flex: 1 1 auto; min-height: 0; overflow-y: auto; overscroll-behavior: contain; padding: 16px 18px 18px; scrollbar-width: thin; }
  .stack { display: grid; gap: 14px; }
  .notices:empty { display: none; }
  .notices { display: grid; gap: 8px; margin-bottom: 14px; }
  .notice { background: #fff4d9; border-radius: 8px; color: #5a4100; font-size: 12.5px; padding: 8px 11px; }

  .fields { display: grid; gap: 12px; grid-template-columns: 1fr 1fr; }
  .field { font-size: 13px; font-weight: 600; }
  .field small { color: var(--muted); display: block; font-size: 12px; font-weight: 400; margin-top: 4px; }
  input[type="number"], select { background: #fff; border: 1px solid #a9b8c6; border-radius: 8px; min-height: 36px; padding: 5px 9px; }
  input[type="number"]:hover, select:hover { border-color: var(--navy); }
  .field input { display: block; font-size: 16px; font-weight: 600; margin-top: 5px; min-height: 42px; width: 100%; }

  .result { background: var(--tint); border-radius: 12px; padding: 14px 16px; }
  .result.good { background: #e6f5ec; }
  .result.bad { background: #fdebe9; }
  .verdict { font-weight: 700; }
  .good .verdict { color: #0a6237; }
  .bad .verdict { color: #a8231b; }
  .figures { display: grid; gap: 10px; grid-template-columns: 1.25fr 1fr 1fr; margin-top: 10px; }
  .figures span { color: #44566a; display: block; font-size: 12px; }
  .figures strong { display: block; font-size: 20px; font-variant-numeric: tabular-nums; line-height: 1.25; }
  .allow li { align-items: center; border-bottom: 1px solid var(--line); display: flex; justify-content: space-between; padding: 8px 0; }
  .allow li:last-child { border: 0; }
  .grade { background: var(--tint); border-radius: 6px; color: var(--navy); font-weight: 700; min-width: 38px; padding: 2px 8px; text-align: center; }

  .check { align-items: center; cursor: pointer; display: flex; gap: 9px; }
  .check input { accent-color: var(--navy); height: 17px; margin: 0; width: 17px; }
  details { border: 1px solid var(--line); border-radius: 10px; overflow: hidden; }
  .semesters { display: grid; gap: 8px; }
  summary { align-items: center; cursor: pointer; display: flex; gap: 10px; list-style: none; padding: 11px 13px; }
  summary::-webkit-details-marker { display: none; }
  summary::before { border: solid var(--muted); border-width: 0 2px 2px 0; content: ""; flex: none; height: 7px; transform: rotate(-45deg); transition: transform .15s; width: 7px; }
  details[open] > summary::before { transform: rotate(45deg); }
  summary:hover, details[open] > summary { background: var(--tint); }
  summary:focus-visible { outline-offset: -2px; }
  summary span { flex: 1; font-weight: 600; }
  summary strong { color: var(--navy); font-variant-numeric: tabular-nums; white-space: nowrap; }
  .module { align-items: center; border-top: 1px solid var(--line); display: flex; gap: 12px; justify-content: space-between; padding: 8px 13px; }
  .module > div { min-width: 0; overflow-wrap: anywhere; }
  .module select { flex: none; width: 144px; }
  .module.changed { background: #fff4d9; }
  .module.changed select { border-color: #a87900; font-weight: 700; }

  .action { background: #fff; border: 1px solid var(--navy); border-radius: 8px; color: var(--navy); font-weight: 600; min-height: 38px; padding: 6px 14px; }
  .action:hover { background: var(--tint); }
  .scale { display: grid; gap: 8px 22px; grid-template-columns: 1fr 1fr; }
  .scale label { align-items: center; display: flex; font-weight: 600; justify-content: space-between; }
  .scale input { width: 84px; }

  .launcher { align-items: center; background: var(--navy); border: 0; border-radius: 26px; bottom: 16px; box-shadow: 0 8px 24px -4px rgba(0, 44, 90, .5); color: #fff; display: flex; gap: 9px; padding: 11px 20px; }
  .launcher:hover { background: var(--navy-deep); }
  .launcher strong { font-size: 18px; font-variant-numeric: tabular-nums; line-height: 1.3; }
  @media (max-width: 380px) { .figures, .fields { grid-template-columns: 1fr; } }
  @media (prefers-reduced-motion: reduce) { * { animation: none !important; transition: none !important; } }
  @media print { .panel, .launcher { display: none !important; } }
`;

const storage = (globalThis.browser ?? globalThis.chrome).storage.local;

// Builds elements with text nodes only, so page text is never treated as HTML.
function h(tag, props = {}, ...children) {
  const element = Object.assign(document.createElement(tag), props);
  element.append(...children.flat().filter((child) => child != null));
  return element;
}

const fixed = (value, digits = 2) => (Number.isFinite(value) ? value.toFixed(digits) : "-");
const stat = (label, value) => h("div", {}, h("span", {}, label), h("strong", {}, value));

function closeIcon() {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  svg.setAttribute("viewBox", "0 0 16 16");
  svg.setAttribute("aria-hidden", "true");
  for (const [name, value] of Object.entries({ d: "M3 3l10 10M13 3L3 13", stroke: "currentColor", "stroke-width": "2", "stroke-linecap": "round" })) {
    path.setAttribute(name, value);
  }
  svg.append(path);
  return svg;
}

async function startPanel() {
  const results = parseResults(document);
  if (!results) return;

  const { semesters } = results;
  const modules = semesters.flatMap((semester) => semester.modules);
  const whatIfKey = `whatIf:${results.registration}`;
  const stored = await storage.get(["settings", whatIfKey]);
  const settings = { target: "", degreeCredits: "", countProvisional: true, open: window.innerWidth >= 1200, scale: DEFAULT_SCALE, ...stored.settings };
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

  const officialGrade = (module) =>
    (module.provisional && !settings.countProvisional ? "Pending" : module.grade);
  const gradeOf = (module) => whatIf.get(module) ?? officialGrade(module);

  const score = h("strong");
  const launcherScore = h("strong");
  const facts = h("div", { className: "facts" });
  const fill = h("div", { className: "fill" });
  const mark = h("div", { className: "mark" });
  const scoreLabel = h("span");
  const targetLabel = h("span");
  const edited = h("p", { className: "edited" });
  const notices = h("div", { className: "notices" });
  const plan = h("div", { className: "stack" });
  plan.setAttribute("aria-live", "polite");
  const moduleLists = h("div", { className: "semesters" });
  const scaleGrid = h("div", { className: "scale" });

  function update() {
    const { scale } = settings;
    const attempts = latestAttempts(semesters, gradeOf, scale);
    const total = totalFor(attempts, gradeOf, scale);
    const uncounted = attempts.filter((module) =>
      module.gpaCredits > 0 && scale[gradeOf(module)] === undefined).length;
    const best = Math.max(...Object.values(scale));
    const percent = (value) => `${best > 0 ? Math.min(100, (value / best) * 100) : 0}%`;
    const target = Number.parseFloat(settings.target);

    score.textContent = launcherScore.textContent = fixed(total.gpa);
    facts.replaceChildren(
      h("div", {}, `${fixed(total.credits, 1)} GPA credits counted`),
      h("div", {}, `${uncounted} ${uncounted === 1 ? "module" : "modules"} not counted yet`));
    fill.style.width = percent(total.gpa ?? 0);
    mark.hidden = !(target >= 0 && target <= best);
    mark.style.left = percent(target);
    scoreLabel.textContent = whatIf.size ? "CGPA with your changes" : "Your CGPA (unofficial)";
    targetLabel.textContent = mark.hidden ? `out of ${fixed(best)}` : `Target ${fixed(target)}`;

    const official = totalFor(latestAttempts(semesters, officialGrade, scale), officialGrade, scale);
    edited.hidden = undoGrades.hidden = whatIf.size === 0;
    edited.textContent = `${whatIf.size} ${whatIf.size === 1 ? "grade" : "grades"} changed by you. Without changes: ${fixed(official.gpa)}`;

    notices.replaceChildren(...buildNotices(attempts));
    plan.replaceChildren(...buildPlan(attempts, total));
    for (const refresh of refreshers) refresh();
  }

  function buildNotices(attempts) {
    const { scale } = settings;
    const messages = [];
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
    return messages.map((message) => h("p", { className: "notice" }, message));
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
    const resultCard = (tone, verdict) => h("div", { className: `result ${tone}` },
      h("p", { className: "verdict" }, verdict),
      h("div", { className: "figures" },
        stat("Average needed", result.possible ? fixed(needed) : "-"),
        stat("Credits left", fixed(result.remaining, 1)),
        stat("Highest CGPA", fixed(result.highest))));

    const nodes = [];
    if (!result.possible) {
      nodes.push(resultCard("bad", `${fixed(target)} is out of reach with this credit total, even with top grades in everything left.`));
    } else if (result.needed <= 0) {
      nodes.push(resultCard("good", `You will finish at ${fixed(target)} or above whatever you get in the remaining credits.`));
    } else {
      nodes.push(
        resultCard("good", `${fixed(target)} is possible`),
        h("div", { className: "allow" },
          h("p", {}, "With top grades in everything else, you can afford one of these:"),
          h("ul", {}, result.allowance.map(({ grade, credits }) =>
            h("li", {}, h("span", { className: "grade" }, grade), h("span", {}, "up to ", h("strong", {}, String(credits)), " credits"))))));
    }
    nodes.push(h("p", { className: "muted" }, `Your total includes ${nonGpaCredits} non-GPA credits listed on this page. Ungraded modules count as credits left.`));
    return nodes;
  }

  let refreshers = [];
  function buildModuleLists() {
    // Keep the same semesters expanded when the lists are rebuilt.
    const wasOpen = [...moduleLists.children].map((item) => item.open);
    refreshers = [];
    moduleLists.replaceChildren(...semesters.map((semester, index) => {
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
        const credits = module.gpaCredits ? `${fixed(module.gpaCredits, 1)} credits` : `${fixed(module.nonGpaCredits, 1)} non-GPA credits`;
        const row = h("li", {},
          h("div", {}, h("div", {}, module.title), h("div", { className: "muted" }, `${module.code} · ${credits}`)),
          select);
        refreshers.push(() => {
          select.value = whatIf.get(module) ?? "";
          row.className = whatIf.has(module) ? "module changed" : "module";
        });
        return row;
      });

      return h("details", { open: wasOpen[index] ?? index === semesters.length - 1 },
        h("summary", {}, h("span", {}, semester.name), sgpa),
        h("ul", {}, rows));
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
        buildModuleLists();
        update();
      });
      return h("label", {}, grade, input);
    }));
  }

  const settingField = (label, hint, name, props) => {
    const input = h("input", { type: "number", min: "0", value: settings[name], ...props });
    input.addEventListener("input", () => {
      settings[name] = input.value;
      saveSettings();
      update();
    });
    return h("label", { className: "field" }, label, input, h("small", {}, hint));
  };

  const provisional = h("input", { type: "checkbox", checked: settings.countProvisional });
  provisional.addEventListener("change", () => {
    settings.countProvisional = provisional.checked;
    saveSettings();
    update();
  });

  const undoGrades = h("button", { type: "button", className: "action" }, "Undo all grade changes");
  undoGrades.addEventListener("click", () => {
    whatIf.clear();
    saveWhatIf();
    update();
  });

  const resetScale = h("button", { type: "button", className: "action" }, "Restore default grade points");
  resetScale.addEventListener("click", () => {
    settings.scale = { ...DEFAULT_SCALE };
    for (const [module, to] of whatIf) if (settings.scale[to] === undefined) whatIf.delete(module);
    saveSettings();
    saveWhatIf();
    buildScale();
    buildModuleLists();
    update();
  });

  const hasProvisional = modules.some((module) => module.provisional);
  const pages = [
    ["Target", h("div", { className: "stack" },
      h("div", { className: "fields" },
        settingField("Target CGPA", "What you want to finish with", "target", { step: "0.01" }),
        settingField("Degree credits", "Total, including non-GPA", "degreeCredits", { step: "0.5" })),
      plan)],
    ["Try grades", h("div", { className: "stack" },
      h("p", { className: "muted" }, "Pick a different grade to see its effect. Your official results do not change."),
      hasProvisional ? h("label", { className: "check" }, provisional, "Count provisional grades") : null,
      undoGrades, moduleLists)],
    ["Grade points", h("div", { className: "stack" },
      h("p", { className: "muted" }, "LearnOrg does not list grade points. Change these if your programme uses others; leave one blank to exclude that grade."),
      scaleGrid, resetScale)]
  ];

  const body = h("div", { className: "body" }, notices, pages.map(([, page]) => page));
  const tabs = pages.map(([name, page], index) => {
    const tab = h("button", { type: "button", id: `tab-${index}` }, name);
    page.id = `page-${index}`;
    tab.setAttribute("role", "tab");
    tab.setAttribute("aria-controls", page.id);
    page.setAttribute("role", "tabpanel");
    page.setAttribute("aria-labelledby", tab.id);
    tab.addEventListener("click", () => selectTab(index));
    tab.addEventListener("keydown", (event) => {
      const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
      if (!step) return;
      event.preventDefault();
      const next = (index + step + tabs.length) % tabs.length;
      selectTab(next);
      tabs[next].focus();
    });
    return tab;
  });
  const selectTab = (selected) => {
    pages.forEach(([, page], index) => {
      page.hidden = index !== selected;
      tabs[index].setAttribute("aria-selected", String(index === selected));
      tabs[index].tabIndex = index === selected ? 0 : -1;
    });
    body.scrollTop = 0;
  };
  const tabList = h("div", { className: "tabs" }, tabs);
  tabList.setAttribute("role", "tablist");

  const close = h("button", { type: "button", className: "close", title: "Minimise" }, closeIcon());
  close.setAttribute("aria-label", "Minimise calculator");
  const launcher = h("button", { type: "button", className: "launcher" }, "CGPA", launcherScore);
  launcher.setAttribute("aria-label", "Open CGPA calculator");
  const panel = h("section", { className: "panel" },
    h("header", { className: "hero" },
      h("div", { className: "bar" }, h("h2", {}, "UOM CGPA Calculator"), close),
      h("div", { className: "score" }, score, facts),
      h("div", { className: "track" }, fill, mark),
      h("div", { className: "legend" }, scoreLabel, targetLabel),
      edited),
    tabList, body);
  panel.setAttribute("aria-label", "UOM CGPA Calculator");

  const showPanel = (open) => {
    panel.hidden = !open;
    launcher.hidden = open;
  };
  const toggle = (open) => {
    settings.open = open;
    saveSettings();
    showPanel(open);
    (open ? close : launcher).focus();
  };
  close.addEventListener("click", () => toggle(false));
  launcher.addEventListener("click", () => toggle(true));

  buildScale();
  buildModuleLists();
  update();
  selectTab(0);
  showPanel(settings.open);

  const host = h("div", { id: "uom-cgpa-calculator" });
  host.attachShadow({ mode: "open" }).append(h("style", {}, PANEL_CSS), panel, launcher);
  document.body.append(host);

  // Start below LearnOrg's Logout links, then move up as they scroll out of view.
  const logout = [...document.links].find((link) => /^logout$/i.test(link.textContent.trim()));
  const place = () => {
    const below = logout ? logout.getBoundingClientRect().bottom + 10 : 0;
    host.style.setProperty("--top", `${Math.max(16, Math.min(140, below))}px`);
  };
  place();
  window.addEventListener("scroll", place, { passive: true });
  window.addEventListener("resize", place);
}

startPanel().catch((error) => console.error("UOM CGPA Calculator:", error));
