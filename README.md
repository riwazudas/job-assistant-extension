# Job Assistant Chrome Extension

A Chrome extension that helps job seekers by analyzing job fit, generating cover letters, and assisting with form filling using Google's Gemini AI.

## Features

- **Job Fit Analysis**: Analyzes how well your resume matches a job posting
- **Cover Letter Generator**: Creates personalized cover letters based on your resume and the job description
- **Form Filler**: Extracts relevant information from your resume to help fill application forms
- **AI-Powered**: Uses Google's Gemini LLM for intelligent analysis

## Installation

1. Clone or download this repository
2. Open Chrome and go to `chrome://extensions/`
3. Enable "Developer mode" in the top right
4. Click "Load unpacked" and select the extension folder
5. The Job Assistant icon will appear in your Chrome toolbar

## Setup

### 1. Get a Gemini API Key

1. Go to [Google AI Studio](https://makersuite.google.com/app/apikey)
2. Sign in with your Google account
3. Click "Create API Key"
4. Copy your API key

### 2. Configure the Extension

1. Click the Job Assistant icon in your toolbar
2. Paste your Gemini API key in the "Gemini API Key" field
3. Click "Save API Key"
4. Upload your resume (supports .txt, .pdf, .doc, .docx files)
5. Click "Save Resume"

## Usage

1. Navigate to any job listing page (LinkedIn, Indeed, company career pages, etc.)
2. Click the Job Assistant icon
3. Choose an action:
   - **Job Fit Analysis**: Get a detailed analysis of how well you match the job
   - **Generate Cover Letter**: Create a customized cover letter
   - **Fill Form**: Get structured data to help fill application forms

## Supported Job Sites

The extension works on most job listing websites, including:
- LinkedIn
- Indeed
- Glassdoor
- Company career pages
- And many more!

## File Structure

```
job-assistant-extension/
├── manifest.json          # Extension configuration
├── popup.html            # Extension popup UI
├── popup.js              # Popup logic
├── content.js            # Content script for extracting job data
├── background.js         # Background service worker
├── styles.css            # Styling
└── icons/               # Extension icons (to be added)
```

## Privacy & Security

- Your resume and API key are stored locally in Chrome storage
- No data is sent to any server except Google's Gemini API
- The extension only accesses the current tab when you click an action button

## Troubleshooting

### "Could not extract job data"
- Make sure you're on a job listing page
- The page should be fully loaded before using the extension

### API Errors
- Verify your Gemini API key is correct
- Check your internet connection
- Ensure you haven't exceeded the API rate limits

### Resume not uploading
- Supported formats: .txt, .pdf, .doc, .docx
- For PDFs, the text must be selectable (not scanned images)

## Development

To modify the extension:

1. Make your changes to the source files
2. Go to `chrome://extensions/`
3. Click the refresh icon on the Job Assistant extension card

## Future Enhancements

- [ ] Support for more document formats
- [ ] Job application tracking
- [ ] Browser history of analyses
- [ ] Custom prompt templates
- [ ] Multiple resume support
- [ ] Export functionality for cover letters

## License

MIT License

## Support

For issues or feature requests, please open an issue on the GitHub repository.
