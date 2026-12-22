# Store submission: copy and paste

Upload `uom-cgpa-calculator-1.1.0.zip` to both stores.

## Both stores

**Name:** UOM CGPA Calculator

**Short description / summary:**
Unofficial. Adds a CGPA summary, target planner and what-if grades to the University of Moratuwa LearnOrg results page.

**Full description:**

See your CGPA directly on the LearnOrg "View My Results" page.

- Stays beside your results as you scroll, and shrinks to a small button
- CGPA and counted GPA credits, calculated from the results on the page
- Target planner: enter a target CGPA and your degree credits to see the average you need
- What-if grades: try different grades without changing your official results
- Choose whether provisional grades count
- Editable grade points, with a warning if they do not match the SGPAs on the page

It works for any intake, because modules, grades and credits are read from your own results page.

Everything stays in your browser. The extension makes no network requests and never asks for your password.

You need a University of Moratuwa LearnOrg account. This is an unofficial student project, not made or endorsed by the University of Moratuwa. Figures are estimates; your official results are those issued by the university.

**Privacy policy URL:** https://github.com/Ifaz-Ikram/GPA-Calculator/blob/main/PRIVACY.md
**Website:** https://github.com/Ifaz-Ikram/GPA-Calculator
**Support:** https://github.com/Ifaz-Ikram/GPA-Calculator/issues

**Screenshots:** `screenshot-1.png`, `screenshot-2.png` (made-up student data)

## Chrome Web Store

https://chrome.google.com/webstore/devconsole

- **Category:** Education (or the closest one offered). **Language:** English
- **Small promo tile:** `promo-440x280.png`
- **Single purpose:** Calculate and plan a student's CGPA on the LearnOrg results page.
- **Why `storage`:** Saves the student's target, degree credits, grade points, what-if grades and whether the panel is open on their device.
- **Why access to lms.uom.lk:** The extension reads grades and credits from the results page and shows the calculator there. It runs on that one page only.
- **Remote code:** No
- **Data usage:** The extension handles a registration number and grades on the device only and sends nothing. Read the form's own definitions before ticking, and keep your answers consistent with the privacy policy.

**Notes for the reviewer (Test instructions):**
The results page needs a university login, which I cannot share. The extension runs only on https://lms.uom.lk/mis_exam/reports/view_my_results.php and adds a panel fixed to the right of the window. The screenshots show it working with sample data. The code is not minified: results.js reads the table and calculates, and panel.js draws the panel.

## Firefox Add-ons

https://addons.mozilla.org/developers/addon/submit/distribution

- Choose **On this site** so that Mozilla lists it publicly.
- **Compatibility:** Firefox for desktop only
- **Does it use minified or generated code?** No
- **License:** your choice ("All Rights Reserved" if unsure; the repository has no licence yet)
- **Notes to reviewer:** use the Chrome reviewer notes above.
