const curriculumFile = "data/curriculum.json";
const privateStudentFile = "data.local/student.local.json";

const gradePoints = {
  "A+": 4.0,
  A: 4.0,
  "A-": 3.7,
  "B+": 3.3,
  B: 3.0,
  "B-": 2.7,
  "C+": 2.3,
  C: 2.0,
  "C-": 1.7,
  D: 1.0,
  F: 0.0,
  "I-we": 0.0,
  "I-ca": 0.0
};

const excludedGrades = new Set(["Pending", "N", "W", ""]);
const gradeOptions = ["Pending", "A+", "A", "A-", "B+", "B", "B-", "C+", "C", "C-", "D", "F", "I-we", "I-ca", "N", "W"];
const storageKey = "cgpa-calculator-state-v1";
const plannerStorageKey = "cgpa-calculator-planner-v1";
const plannerDefaults = { target: 3.7, degreeCredits: 150 };
const maxGradePoint = 4.0;
let semesters = [];

function round2(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function formatNumber(value) {
  return Number.isFinite(value) ? value.toFixed(2) : "-";
}

function loadSavedState() {
  try {
    return JSON.parse(localStorage.getItem(storageKey)) || {};
  } catch {
    return {};
  }
}

function getGradeMap(state) {
  if (!state) return {};
  if (state.grades) return state.grades;

  const grades = {};
  for (const semester of state.semesters || []) {
    for (const module of semester.modules || []) {
      if (module.code && module.grade) {
        grades[module.code] = module.grade;
      }
    }
  }

  return grades;
}

async function loadPrivateStudentFile() {
  try {
    const response = await fetch(privateStudentFile, { cache: "no-store" });
    if (!response.ok) return {};
    return await response.json();
  } catch {
    return {};
  }
}

function applyStudentState(state) {
  if (!state || Object.keys(state).length === 0) return;
  const grades = getGradeMap(state);

  for (const semester of semesters) {
    for (const module of semester.modules) {
      if (grades[module.code]) {
        module.grade = grades[module.code];
      }
    }
  }

  if (state.registrationNumber) {
    document.querySelector("#registrationNumber").value = state.registrationNumber;
  }

  if (state.studentName) {
    document.querySelector("#studentName").value = state.studentName;
  }
}

function saveState() {
  const grades = {};
  for (const semester of semesters) {
    for (const module of semester.modules) {
      grades[module.code] = module.grade;
    }
  }

  localStorage.setItem(storageKey, JSON.stringify({
    registrationNumber: document.querySelector("#registrationNumber").value,
    studentName: document.querySelector("#studentName").value,
    grades
  }));

  setStatus("Saved in this browser.");
}

function setStatus(message) {
  const status = document.querySelector("#saveStatus");
  status.textContent = message;
  window.clearTimeout(setStatus.timeout);
  setStatus.timeout = window.setTimeout(() => {
    status.textContent = "";
  }, 3000);
}

function moduleCountsForGpa(module) {
  return module.gpaCredits > 0 && !excludedGrades.has(module.grade);
}

function calculateSemester(semester) {
  let weightedPoints = 0;
  let credits = 0;

  for (const module of semester.modules) {
    if (!moduleCountsForGpa(module)) continue;
    weightedPoints += module.gpaCredits * gradePoints[module.grade];
    credits += module.gpaCredits;
  }

  return {
    sgpa: credits > 0 ? round2(weightedPoints / credits) : null,
    credits,
    weightedPoints
  };
}

function calculateCgpa() {
  let weightedPoints = 0;
  let credits = 0;

  for (const semester of semesters) {
    const result = calculateSemester(semester);
    weightedPoints += result.weightedPoints;
    credits += result.credits;
  }

  return {
    cgpa: credits > 0 ? round2(weightedPoints / credits) : null,
    credits,
    weightedPoints
  };
}

function calculatePlan(target, degreeCredits) {
  const { credits, weightedPoints } = calculateCgpa();
  const nonGpaCredits = semesters
    .flatMap((semester) => semester.modules)
    .reduce((sum, module) => sum + module.nonGpaCredits, 0);
  const gpaCredits = degreeCredits - nonGpaCredits;
  const remaining = gpaCredits - credits;
  if (remaining <= 0) return { nonGpaCredits, gpaCredits, remaining };

  const highest = (weightedPoints + remaining * maxGradePoint) / gpaCredits;
  const sparePoints = (highest - target) * gpaCredits;
  const creditsAllowedAt = (grade) => {
    const allowed = sparePoints / (maxGradePoint - gradePoints[grade]);
    return Math.max(0, Math.min(remaining, Math.floor(allowed + 1e-9)));
  };

  return {
    nonGpaCredits,
    gpaCredits,
    remaining,
    highest,
    needed: (target * gpaCredits - weightedPoints) / remaining,
    possible: sparePoints >= -1e-9,
    allowance: ["A-", "B+", "B"].map((grade) => [grade, creditsAllowedAt(grade)])
  };
}

function renderPlanner() {
  const output = document.querySelector("#plannerResult");
  const target = document.querySelector("#targetGpa").valueAsNumber;
  const degreeCredits = document.querySelector("#degreeCredits").valueAsNumber;

  if (!(target >= 0 && target <= maxGradePoint) || !(degreeCredits > 0)) {
    output.innerHTML = `<p class="pending-text">Enter a target from 0 to 4 and your total degree credits.</p>`;
    return;
  }

  const plan = calculatePlan(target, degreeCredits);
  if (plan.remaining <= 0) {
    output.innerHTML = `<p>No GPA credits remain: your graded modules already cover the ${plan.gpaCredits} GPA credits in this total.</p>`;
    return;
  }

  // Round the needed average up so that the figure shown is always enough.
  const neededText = formatNumber(Math.max(0, Math.ceil(plan.needed * 100 - 1e-9) / 100));
  const targetText = formatNumber(target);
  let verdict;
  if (!plan.possible) {
    verdict = `<p class="pending-text">${targetText} is out of reach with this credit total, even with an A in everything left.</p>`;
  } else if (plan.needed <= 0) {
    verdict = `<p class="included">You will finish at ${targetText} or above whatever you get in the remaining credits.</p>`;
  } else {
    const allowance = plan.allowance.map(([grade, credits]) => `<li><strong>${grade}</strong> in up to ${credits} credits</li>`).join("");
    verdict = `
      <p class="included">${targetText} is possible.</p>
      <p>With an A in everything else, you can afford one of these:</p>
      <ul>${allowance}</ul>
    `;
  }

  output.innerHTML = `
    <div class="planner-stats">
      <div><span>Average needed</span><strong>${plan.possible ? neededText : "-"}</strong></div>
      <div><span>GPA credits left</span><strong>${plan.remaining.toFixed(1)}</strong></div>
      <div><span>Highest possible CGPA</span><strong>${formatNumber(plan.highest)}</strong></div>
    </div>
    ${verdict}
    <p class="planner-note">Total includes ${plan.nonGpaCredits} non-GPA credits. Pending modules count as credits left.</p>
  `;
}

function initPlanner() {
  let saved = {};
  try {
    saved = JSON.parse(localStorage.getItem(plannerStorageKey)) || {};
  } catch {
    // Fall back to the defaults.
  }

  const targetInput = document.querySelector("#targetGpa");
  const creditsInput = document.querySelector("#degreeCredits");
  targetInput.value = saved.target ?? plannerDefaults.target;
  creditsInput.value = saved.degreeCredits ?? plannerDefaults.degreeCredits;

  for (const input of [targetInput, creditsInput]) {
    input.addEventListener("input", () => {
      renderPlanner();
      if (!targetInput.value || !creditsInput.value) return;
      localStorage.setItem(plannerStorageKey, JSON.stringify({
        target: targetInput.valueAsNumber,
        degreeCredits: creditsInput.valueAsNumber
      }));
    });
  }
}

function renderGradeRules() {
  const rules = [
    ["A+", "4.00", "85 and above"],
    ["A", "4.00", "75 to 84"],
    ["A-", "3.70", "70 to 74"],
    ["B+", "3.30", "65 to 69"],
    ["B", "3.00", "60 to 64"],
    ["B-", "2.70", "55 to 59"],
    ["C+", "2.30", "50 to 54"],
    ["C", "2.00", "45 to 49"],
    ["C-", "1.70", "40 to 44"],
    ["D", "1.00", "35 to 39"],
    ["F / I", "0.00", "Fail or incomplete"],
    ["N / W", "---", "Excluded from GPA"]
  ];

  document.querySelector("#gradeRules").innerHTML = rules.map(([grade, point, benchmark]) => `
    <div class="rule-card">
      <strong>${grade}</strong>
      <span>${point}</span>
      <span>${benchmark}</span>
    </div>
  `).join("");
}

function render() {
  const container = document.querySelector("#semesters");

  container.innerHTML = semesters.map((semester, semesterIndex) => {
    const result = calculateSemester(semester);
    const sgpaText = semester.notApplicable ? "NOT APPLICABLE" : formatNumber(result.sgpa);
    const pendingClass = result.sgpa === null || semester.notApplicable ? " pending" : "";

    const rows = semester.modules.map((module, moduleIndex) => {
      const counts = moduleCountsForGpa(module);
      const points = counts ? gradePoints[module.grade].toFixed(2) : "-";
      const pendingClassName = module.grade === "Pending" ? " pending-text" : "";

      return `
        <tr>
          <td class="code">${module.code}</td>
          <td>${module.title}</td>
          <td class="grade">
            <select class="grade-select${pendingClassName}" data-semester="${semesterIndex}" data-module="${moduleIndex}" aria-label="${module.code} grade">
              ${gradeOptions.map((grade) => `<option value="${grade}"${grade === module.grade ? " selected" : ""}>${grade}</option>`).join("")}
            </select>
          </td>
          <td class="credits">${module.gpaCredits || "-"}</td>
          <td class="credits">${module.nonGpaCredits || "-"}</td>
          <td class="points">${points}</td>
          <td class="${counts ? "included" : "excluded"}">${counts ? "Yes" : "No"}</td>
        </tr>
      `;
    }).join("");

    return `
      <article class="semester">
        <header class="semester-header">
          <h2>${semester.name}</h2>
          <div class="sgpa${pendingClass}">SGPA: ${sgpaText}</div>
        </header>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th class="code">Module Code</th>
                <th>Module Title</th>
                <th class="grade">Grade</th>
                <th class="credits">GPA Credits</th>
                <th class="credits">Non-GPA Credits</th>
                <th class="points">Points</th>
                <th class="credits">Counts</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
      </article>
    `;
  }).join("");

  const cgpa = calculateCgpa();
  document.querySelector("#cgpa").textContent = formatNumber(cgpa.cgpa);
  document.querySelector("#totalCredits").textContent = cgpa.credits.toFixed(1);
  renderPlanner();
}

function bindEvents() {
  document.querySelector("#semesters").addEventListener("change", (event) => {
    if (!event.target.matches(".grade-select")) return;
    const semesterIndex = Number(event.target.dataset.semester);
    const moduleIndex = Number(event.target.dataset.module);
    semesters[semesterIndex].modules[moduleIndex].grade = event.target.value;
    render();
  });

  document.querySelector("#saveButton").addEventListener("click", saveState);

  document.querySelector("#resetButton").addEventListener("click", () => {
    localStorage.removeItem(storageKey);
    window.location.reload();
  });
}

async function init() {
  const saved = loadSavedState();
  const privateStudent = await loadPrivateStudentFile();
  const response = await fetch(curriculumFile);
  if (!response.ok) throw new Error(`Could not load ${curriculumFile}`);

  const curriculum = await response.json();
  semesters = curriculum.semesters.map((semester) => ({
    ...semester,
    modules: semester.modules.map((module) => ({
      ...module,
      grade: "Pending"
    }))
  }));

  applyStudentState(privateStudent);
  applyStudentState(saved);

  renderGradeRules();
  initPlanner();
  render();
  bindEvents();
}

init().catch((error) => {
  document.querySelector("#semesters").innerHTML = `<p class="pending-text">${error.message}</p>`;
});
