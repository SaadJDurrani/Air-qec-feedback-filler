
# QE Feedback Assistant

A lightweight Chrome and Microsoft Edge browser extension designed to simplify university Quality Enhancement (QE) evaluation forms using JavaScript and Manifest V3.

## Features

- Course Evaluation
- Teacher Evaluation
- Online Learning Evaluation
- Configurable ratings (A, B, C, D)
- Custom feedback comments
- Dynamic question detection
- Automatic teacher and course selection
- Automatic form submission
- Session persistence across page reloads
- Start and Stop controls
- Locally saved preferences

## Installation

1. Download this repository using Code > Download ZIP.
2. Extract the downloaded ZIP file.
3. Open Google Chrome.
4. Open Extensions in chrome or Navigate to `chrome://extensions/`.
5. Enable Developer Mode.
6. Click Load Unpacked.
7. Select the extracted folder containing `manifest.json`.
8. Pin the extension to your browser toolbar.

## How to Use

1. Log in to your university portal.
2. Open the relevant QE evaluation form.
3. Click the QE Feedback Assistant extension icon.
4. Select Course, Teacher, or Online Learning Evaluation.
5. Configure your ratings and comments.
6. Select your preferred submission mode.
7. Click Start.

## Submission Modes

| Mode | Description |
|---|---|
| Fill Only | Automatically fills the evaluation without submitting. |
| Submit One | Fills and submits one evaluation. |
| Submit and Continue | Proceeds through available evaluations when submission can be confirmed. |

## Technologies Used

- HTML5
- CSS3
- JavaScript
- Chrome Extension API
- Manifest V3
- Chrome Storage API

## Browser Compatibility

- Google Chrome
- Microsoft Edge

## Privacy

The extension stores preferences locally in the browser. It does not collect passwords, use external servers, or include analytics.

## Disclaimer

This is an independent utility and is not officially affiliated with any university. Users should provide accurate feedback and comply with their institution's policies.

Live portal compatibility has not been fully verified. Use Fill Only mode initially to check that the extension works correctly.

## Version

v1.0.0
