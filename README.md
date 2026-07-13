# CGPA Calculator

A static CGPA calculator for the Intake 2023 module structure.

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
- `data/curriculum.json`
- `data.local/.gitkeep`
- `data.local/student.local.example.json`
- `.gitignore`
- `README.md`

Do not commit `data.local/student.local.json` or any other real private data file.
