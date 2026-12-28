# QE Feedback Assistant — Chrome / Edge (Manifest V3)

A local browser extension for three university evaluation forms. No external server, account credentials, or analytics are included. Only grant access to your university portal. Your chosen ratings, comments and active tab's progress are stored locally by the browser. The extension does not bypass authentication, validation or portal restrictions.

## Install

1. Extract the ZIP to a permanent folder.
2. Open Chrome and visit **chrome://extensions** (Edge: **edge://extensions**).
3. Turn on **Developer mode**.
4. Choose **Load unpacked**, then select the extracted `qe-feedback-assistant` folder containing `manifest.json`.
5. Pin **QE Feedback Assistant** using the browser's Extensions (puzzle-piece) menu.

## Use

1. Log into the university portal normally and open the matching Course Evaluation, Teacher Evaluation, or Online Learning Evaluation page.
2. Click the extension, select the matching tab and set the A/B/C/D rating and edit the comments. These are templates, not verified ratings of your actual teachers.
3. Choose a mode:
   - **Fill only** (default): fills the currently available form without saving; review and submit manually.
   - **Fill and submit one evaluation**: clicks Save once and checks for evidence of completion.
   - **Submit and continue to next evaluation**: attempts to move through available entries while the portal confirms previous submissions. Uses the same configured feedback for every entry in that session. Choose this only when those answers are accurate for all entries.
4. Leave automatic selection enabled if you want the extension to select a course/teacher when necessary. If disabled, choose entries manually.
5. Confirm that the configured feedback reflects your own experience, then click **Start**. Chrome will ask for permission for the portal host the first time.
6. Use **Stop** to halt future actions; a submission already sent cannot be undone by this extension. Reopen the popup to see status.

The extension is bound to the originating website and tab. It attempts to resume after reloads/postbacks in that tab without needing to open the popup again. It does not automatically open other evaluation categories or resume after closing the tab. Start each of the three categories separately.

## Form mapping and verification

| Form | Dropdown(s) | Radio groups | Comment textboxes | Save |
|---|---|---|---|---|
| Course | ctl00_ContentPlaceHolder2_cmb_courses | ctl00$ContentPlaceHolder2$q1–q8, detected dynamically | q9, q10, q11 | ctl00_ContentPlaceHolder2_btnSave |
| Teacher | ctl00_ContentPlaceHolder2_ddlTeacher and ddlCourse | ctl00$ContentPlaceHolder2$q<number>, detected dynamically | q14, q15, q16 | ctl00_ContentPlaceHolder2_btnSave |
| Online | ctl00_ContentPlaceHolder1_cmb_courses | ctl00$ContentPlaceHolder1$q<number>, detected dynamically | q20 or the single editable textarea with that prefix | ctl00_ContentPlaceHolder1_btnSave |

All short comment IDs in the table are prefixed with the corresponding ContentPlaceHolder prefix.

**Confirmed from your console output:** Course evaluation questions 1–8, group names and values A–D; text field IDs have not been verified. Teacher/online dropdown, rating group and save selectors come from the previously supplied scripts; teacher comments 14–16 are inferred from the visible question numbers. The online comments selector uses q20, then a single matching textarea as a fallback. Portal behavior, postbacks, dropdown placeholder values, and success messages have not been tested on the live portal.

The extension assumes standard ASP.NET Web Forms dropdowns and DOM IDs. It uses a normal change event and, if no inline change handler is present, attempts a known ASP.NET postback. If the portal uses a different mechanism or displays the form in an iframe, adjustments may be needed.

The extension checks rating and comment fields before saving. Completion is inferred from the submitted entry disappearing or a newly visible explicit success phrase; it cannot guarantee that the server accepted a submission. If it cannot establish completion, the form disappears, the portal changes origin, or required fields are missing, it stops/pauses rather than blindly submitting again. Check the portal's completion indicators. If the portal redirects to a home page, reopen the next evaluation page manually.

## Troubleshooting

- **No evaluation questions found / dropdown not found:** Open the matching evaluation form, select the teacher or course, and wait for it to load. Then start again. Check which evaluation category is selected in the popup.
- **Missing or invalid comment:** Run this read-only console snippet on the form and provide the output:
  ```js
  console.table([...document.querySelectorAll('textarea,input[type="text"]')].map(e=>({id:e.id,name:e.name,maxLength:e.maxLength})));
  ```
- **Submission unconfirmed:** Check if the evaluation was actually accepted before restarting. If it was not accepted, review the portal's validation messages.
- **Permission declined:** Start again and allow access to the portal.
- **Stop:** Stops future attempts. Reloading or uninstalling the extension can also halt the automation. Chrome may let a previously initiated portal request finish.

## Validation

The JavaScript files were syntax-checked and the Manifest parsed as JSON. A mocked DOM/session test covered fill-only and one-evaluation submissions for all three forms, continuous course submission and missing comment rejection. The test did not use a live university account. A full browser integration run was unavailable in the build environment. Start with Fill only to verify selectors on your portal.
