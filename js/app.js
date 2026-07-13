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
    credits
  };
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
  render();
  bindEvents();
}

init().catch((error) => {
  document.querySelector("#semesters").innerHTML = `<p class="pending-text">${error.message}</p>`;
});
