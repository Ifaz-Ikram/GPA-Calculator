# UOM CGPA Calculator

A browser extension for University of Moratuwa students. It adds your CGPA, a target
planner and what-if grades to the LearnOrg **View My Results** page. It reads your
modules, grades and credits from that page, so it works for any intake.

This is an unofficial student project, not made or endorsed by the university.

## Install the extension

1. [Download this project as a ZIP](https://github.com/Ifaz-Ikram/GPA-Calculator/archive/refs/heads/main.zip)
   and extract it. Keep the extracted folder: the browser loads the extension from it.
2. Add it to your browser:

   **Chrome**
   1. Open `chrome://extensions`.
   2. Turn on **Developer mode** (top right).
   3. Click **Load unpacked** and choose the `extension` folder inside the extracted folder.

   **Firefox (142 or later, desktop)**
   1. Open `about:debugging#/runtime/this-firefox`.
   2. Click **Load Temporary Add-on** and choose `manifest.json` inside the `extension` folder.

   Firefox removes temporary add-ons when it restarts, so you will need to load it again.

To update, download the ZIP again, replace the old folder and reload the extension.

## Use it

1. Log in to LearnOrg and open
   [View My Results](https://lms.uom.lk/mis_exam/reports/view_my_results.php).
   The calculator stays on the right of the window as you scroll. Close it to shrink it to a
   small CGPA button, and click that to bring it back.
2. Enter your **Target CGPA** and **Degree credits** (including non-GPA) to see the average you need.
3. Open **Try grades** to see how other grades would change your CGPA. Your
   official results are never changed.
4. Open **Grade points** to check or edit the points used for each grade. LearnOrg does not
   list them, so the extension starts with default values and warns you if they do not match
   the SGPAs on the page.

If a module appears more than once, only the latest graded attempt counts towards the CGPA.
Check this against your faculty's rules if you have repeated a module.

## Extension privacy

The extension runs only on the results page. It never asks for your password and sends
nothing anywhere. Your settings and what-if grades are stored in your own browser, with
your registration number used to label the what-if grades.

# Web app (Intake 2023)

The repository also has a standalone CGPA calculator page for the Intake 2023 module
structure, where you enter grades yourself.

## Privacy model

The repository stores only non-sensitive curriculum metadata in `data/curriculum.json`.
Student identity and grades are not committed. The app can read them from an ignored
local file, and it also stores entered values in your browser's local storage when
you click `Save Grades`.

## Private local data file

Use this when you want your real grades in a file without uploading them to GitHub:

```bash
cp data.local/student.local.example.json data.local/student.local.json
```

Then edit `data.local/student.local.json`.

That file is ignored by Git. The app loads it automatically when running locally:

```json
{
  "registrationNumber": "230000X",
  "studentName": "Your Name",
  "semesters": [
    {
      "name": "Intake 2023 - Semester 1",
      "modules": [
        { "code": "CE1023", "title": "Fluid Mechanics", "grade": "A" },
        { "code": "CS1033", "title": "Programming Fundamentals", "grade": "A+" }
      ]
    }
  ]
}
```

Browser-saved values take priority over `student.local.json`. Use `Reset Saved Grades`
in the app if you want to reload directly from the file.

## Target GPA planner

Enter a target CGPA and your total degree credits (including non-GPA credits) to see
the average you need over the remaining credits. It updates as you change grades, and
the two inputs are remembered in your browser.

## Run locally

```bash
python -m http.server 8000
```

Then open:

```text
http://127.0.0.1:8000/
```

## GitHub-safe files

Commit these:

- `index.html`
- `css/styles.css`
- `js/app.js`
- `extension/`
- `data/curriculum.json`
- `data.local/.gitkeep`
- `data.local/student.local.example.json`
- `.gitignore`
- `README.md`

Do not commit `data.local/student.local.json` or any other real private data file.
