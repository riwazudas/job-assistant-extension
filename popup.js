// popup.js - Main logic for the extension popup

let resumeText = '';
let apiKey = '';

// Load saved data on popup open
document.addEventListener('DOMContentLoaded', async () => {
    await loadSavedData();
    setupEventListeners();
});

// Load saved resume and API key from storage
async function loadSavedData() {
    const data = await chrome.storage.local.get(['resumeText', 'apiKey']);
    
    let hasResume = false;
    let hasApiKey = false;
    
    if (data.resumeText) {
        resumeText = data.resumeText;
        const textarea = document.getElementById('resume-text');
        if (textarea) {
            textarea.value = data.resumeText;
        }
        document.getElementById('resume-status').textContent = '✓ Resume loaded';
        document.getElementById('resume-status').className = 'status-text success';
        hasResume = true;
    }
    
    if (data.apiKey) {
        apiKey = data.apiKey;
        document.getElementById('api-status').textContent = '✓ API key saved';
        document.getElementById('api-status').className = 'status-text success';
        document.getElementById('api-key-input').value = '••••••••';
        hasApiKey = true;
    }
    
    // If both API key and resume are present, show action page by default
    if (hasApiKey && hasResume) {
        switchPage(3);
    }
}

// Setup event listeners
function setupEventListeners() {
    // Resume upload
    document.getElementById('resume-upload').addEventListener('change', handleFileSelect);
    document.getElementById('save-resume').addEventListener('click', handleResumeUpload);
    
    // API key save
    document.getElementById('save-api-key').addEventListener('click', handleApiKeySave);
    
    // Action buttons
    document.getElementById('job-fit-btn').addEventListener('click', () => handleAction('job-fit'));
    document.getElementById('cover-letter-btn').addEventListener('click', () => handleAction('cover-letter'));
    document.getElementById('fill-form-btn').addEventListener('click', () => handleAction('fill-form'));
    
    // Page navigation via buttons
    document.getElementById('go-to-resume')?.addEventListener('click', () => switchPage(2));
    document.getElementById('back-to-api')?.addEventListener('click', () => switchPage(1));
    document.getElementById('go-to-actions')?.addEventListener('click', () => switchPage(3));
    document.getElementById('back-to-resume')?.addEventListener('click', () => switchPage(2));
    
    // Bottom navigation
    document.querySelectorAll('.nav-item').forEach(navItem => {
        navItem.addEventListener('click', (e) => {
            const page = parseInt(e.currentTarget.dataset.page);
            switchPage(page);
        });
    });
    
    // File upload area click
    const uploadArea = document.getElementById('file-upload-area');
    const fileInput = document.getElementById('resume-upload');
    uploadArea?.addEventListener('click', () => fileInput?.click());
    
    // Copy result button
    document.getElementById('copy-result').addEventListener('click', copyResult);
    
    // Download doc button
    document.getElementById('download-doc').addEventListener('click', downloadAsDoc);
}

// Handle file selection display
function handleFileSelect(e) {
    const file = e.target.files[0];
    const fileNameElement = document.getElementById('file-name');
    
    if (file) {
        fileNameElement.innerHTML = `<strong>${file.name}</strong>`;
    } else {
        fileNameElement.textContent = 'Click to upload or drag & drop';
    }
}

// Switch between pages
function switchPage(pageNum) {
    // Update pages
    document.querySelectorAll('.page').forEach(page => {
        page.classList.remove('active');
    });
    document.getElementById(`page-${pageNum}`)?.classList.add('active');
    
    // Update bottom navigation
    document.querySelectorAll('.nav-item').forEach(navItem => {
        navItem.classList.remove('active');
        if (parseInt(navItem.dataset.page) === pageNum) {
            navItem.classList.add('active');
        }
    });
}

// Copy result to clipboard
async function copyResult() {
    const resultText = document.getElementById('result-display').textContent;
    try {
        await navigator.clipboard.writeText(resultText);
        const btn = document.getElementById('copy-result');
        const originalText = btn.textContent;
        btn.textContent = '✓';
        setTimeout(() => {
            btn.textContent = originalText;
        }, 2000);
    } catch (error) {
        console.error('Failed to copy:', error);
    }
}

// Download result as .doc file
function downloadAsDoc() {
    const resultText = document.getElementById('result-display').textContent;
    
    if (!resultText || resultText.includes('Select an action')) {
        return;
    }
    
    // Create a simple RTF-compatible document that Word can open
    const docContent = `{\\rtf1\\ansi\\deff0
{\\fonttbl{\\f0\\fnil\\fcharset0 Arial;}}
{\\colortbl;\\red0\\green0\\blue0;}
\\viewkind4\\uc1\\pard\\cf1\\f0\\fs24
${resultText.replace(/\n/g, '\\par\n')}
}`;
    
    // Alternative: HTML format that Word can also open as .doc
    const htmlContent = `
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; margin: 40px; }
        p { margin-bottom: 12px; }
    </style>
</head>
<body>
    ${resultText.split('\n').map(line => `<p>${line || '&nbsp;'}</p>`).join('')}
</body>
</html>`;
    
    // Create blob and download
    const blob = new Blob([htmlContent], { type: 'application/msword' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cover-letter-${new Date().toISOString().split('T')[0]}.doc`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    // Update button feedback
    const btn = document.getElementById('download-doc');
    const originalText = btn.textContent;
    btn.textContent = '✓';
    setTimeout(() => {
        btn.textContent = originalText;
    }, 2000);
}

// Handle resume upload
async function handleResumeUpload() {
    const textarea = document.getElementById('resume-text');
    const fileInput = document.getElementById('resume-upload');
    const file = fileInput.files[0];
    
    // Priority 1: Check if text is pasted in textarea
    if (textarea.value.trim()) {
        resumeText = textarea.value.trim();
        await chrome.storage.local.set({ resumeText });
        showStatus('resume-status', '✓ Resume text saved successfully', 'success');
        return;
    }
    
    // Priority 2: Check if file is uploaded
    if (file) {
        if (!file.name.endsWith('.txt')) {
            showStatus('resume-status', 'Only .txt files supported. Please paste your resume text instead.', 'error');
            return;
        }
        
        try {
            resumeText = await readFile(file);
            await chrome.storage.local.set({ resumeText });
            if (textarea) {
                textarea.value = resumeText;
            }
            showStatus('resume-status', '✓ Resume file saved successfully', 'success');
        } catch (error) {
            showStatus('resume-status', 'Error reading file', 'error');
            console.error(error);
        }
        return;
    }
    
    showStatus('resume-status', 'Please paste your resume text or upload a .txt file', 'error');
}

// Read file content
function readFile(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => resolve(e.target.result);
        reader.onerror = reject;
        reader.readAsText(file);
    });
}

// Handle API key save
async function handleApiKeySave() {
    const input = document.getElementById('api-key-input');
    apiKey = input.value.trim();
    
    if (!apiKey) {
        showStatus('api-status', 'Please enter an API key', 'error');
        return;
    }
    
    try {
        await chrome.storage.local.set({ apiKey });
        showStatus('api-status', '✓ API key saved', 'success');
        input.value = '••••••••';
    } catch (error) {
        showStatus('api-status', 'Error saving API key', 'error');
        console.error(error);
    }
}

// Handle action button clicks
async function handleAction(action) {
    // Validate prerequisites
    if (!resumeText) {
        showResult('Please upload your resume first.', 'error');
        return;
    }
    
    if (!apiKey) {
        showResult('Please enter your Gemini API key first.', 'error');
        return;
    }
    
    showLoading(true);
    
    try {
        // Get current tab
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        
        // Check if we can access this page
        if (!tab.url || tab.url.startsWith('chrome://') || tab.url.startsWith('chrome-extension://')) {
            showResult('Cannot access this page. Please navigate to a job listing website.', 'error');
            showLoading(false);
            return;
        }
        
        // Try to inject content script if needed and get job data
        let response;
        try {
            // First, try to send message to existing content script
            response = await chrome.tabs.sendMessage(tab.id, { action: 'getJobData' });
        } catch (error) {
            // If content script not loaded, inject it
            try {
                await chrome.scripting.executeScript({
                    target: { tabId: tab.id },
                    files: ['content.js']
                });
                
                // Wait a bit for script to initialize
                await new Promise(resolve => setTimeout(resolve, 100));
                
                // Try sending message again
                response = await chrome.tabs.sendMessage(tab.id, { action: 'getJobData' });
            } catch (injectError) {
                console.error('Failed to inject content script:', injectError);
                showResult('Cannot access this page. Please navigate to a regular job listing website (not a chrome:// or extension page).', 'error');
                showLoading(false);
                return;
            }
        }
        
        if (!response || !response.jobData) {
            showResult('Could not extract job data from this page. Please make sure you are on a job listing page.', 'error');
            showLoading(false);
            return;
        }
        
        // Process the action with Gemini
        if (action === 'fill-form') {
            // For form filling, get structured data from AI and show editable form
            const aiResponse = await processWithGemini(action, response.jobData);
            const formData = parseFormDataFromAI(aiResponse);
            
            // Show editable form interface
            showEditableForm(formData, tab.id);
        } else {
            const result = await processWithGemini(action, response.jobData);
            showResult(result, 'success');
        }
        
    } catch (error) {
        console.error('Error:', error);
        showResult(`An error occurred: ${error.message}. Please refresh the page and try again.`, 'error');
    } finally {
        showLoading(false);
    }
}

// Show editable form with parsed data
function showEditableForm(formData, tabId) {
    const display = document.getElementById('result-display');
    
    const formHTML = `
        <div class="editable-form">
            <h3 style="margin-bottom: 20px; color: #2c3e50;">📝 Review & Edit Form Data</h3>
            <p style="color: #7f8c8d; font-size: 13px; margin-bottom: 20px;">Review the information below and make any necessary edits before applying to the form.</p>
            
            <div class="form-table">
                <div class="form-row">
                    <label class="form-label">Full Name:</label>
                    <input type="text" id="edit-fullName" class="form-input" value="${escapeHtml(formData.fullName)}" placeholder="Enter full name">
                </div>
                
                <div class="form-row">
                    <label class="form-label">Email:</label>
                    <input type="email" id="edit-email" class="form-input" value="${escapeHtml(formData.email)}" placeholder="Enter email">
                </div>
                
                <div class="form-row">
                    <label class="form-label">Phone:</label>
                    <input type="text" id="edit-phone" class="form-input" value="${escapeHtml(formData.phone)}" placeholder="Enter phone number">
                </div>
                
                <div class="form-row">
                    <label class="form-label">LinkedIn:</label>
                    <input type="text" id="edit-linkedin" class="form-input" value="${escapeHtml(formData.linkedin)}" placeholder="LinkedIn URL (optional)">
                </div>
                
                <div class="form-row">
                    <label class="form-label">Website/Portfolio:</label>
                    <input type="text" id="edit-website" class="form-input" value="${escapeHtml(formData.website)}" placeholder="Website URL (optional)">
                </div>
                
                <div class="form-row">
                    <label class="form-label">Location:</label>
                    <input type="text" id="edit-location" class="form-input" value="${escapeHtml(formData.location)}" placeholder="City, State/Country">
                </div>
                
                <div class="form-row">
                    <label class="form-label">Summary:</label>
                    <textarea id="edit-summary" class="form-textarea" rows="3" placeholder="Professional summary">${escapeHtml(formData.summary)}</textarea>
                </div>
                
                <div class="form-row">
                    <label class="form-label">Work Experience:</label>
                    <textarea id="edit-experience" class="form-textarea" rows="5" placeholder="Work experience">${escapeHtml(formData.experience)}</textarea>
                </div>
                
                <div class="form-row">
                    <label class="form-label">Education:</label>
                    <textarea id="edit-education" class="form-textarea" rows="3" placeholder="Education details">${escapeHtml(formData.education)}</textarea>
                </div>
                
                <div class="form-row">
                    <label class="form-label">Skills:</label>
                    <textarea id="edit-skills" class="form-textarea" rows="2" placeholder="Comma-separated skills">${escapeHtml(formData.skills)}</textarea>
                </div>
            </div>
            
            <button id="apply-to-form-btn" class="btn btn-primary" style="width: 100%; margin-top: 20px; padding: 14px; font-size: 15px;">
                ✓ Apply to Form on Webpage
            </button>
            
            <p style="color: #7f8c8d; font-size: 12px; margin-top: 15px; text-align: center;">
                💡 Tip: The extension will automatically match and fill fields on the webpage
            </p>
        </div>
    `;
    
    display.innerHTML = formHTML;
    
    // Add event listener for apply button
    document.getElementById('apply-to-form-btn').addEventListener('click', async () => {
        await applyFormToWebpage(tabId);
    });
    
    // Hide copy/download buttons as they're not relevant for form filling
    document.getElementById('copy-result').classList.add('hidden');
    document.getElementById('download-doc').classList.add('hidden');
}

// Apply edited form data to webpage
async function applyFormToWebpage(tabId) {
    const formData = {
        fullName: document.getElementById('edit-fullName').value,
        email: document.getElementById('edit-email').value,
        phone: document.getElementById('edit-phone').value,
        linkedin: document.getElementById('edit-linkedin').value,
        website: document.getElementById('edit-website').value,
        location: document.getElementById('edit-location').value,
        summary: document.getElementById('edit-summary').value,
        experience: document.getElementById('edit-experience').value,
        education: document.getElementById('edit-education').value,
        skills: document.getElementById('edit-skills').value
    };
    
    const applyBtn = document.getElementById('apply-to-form-btn');
    const originalText = applyBtn.textContent;
    applyBtn.textContent = 'Applying...';
    applyBtn.disabled = true;
    
    try {
        // Send form data to content script to fill the form
        const fillResponse = await chrome.tabs.sendMessage(tabId, { 
            action: 'fillForm', 
            formData: formData 
        });
        
        if (fillResponse.success && fillResponse.filled > 0) {
            applyBtn.textContent = '✓ Applied Successfully!';
            applyBtn.style.background = 'linear-gradient(135deg, #4CAF50 0%, #45a049 100%)';
            
            // Show success message
            const successMsg = document.createElement('div');
            successMsg.style.cssText = 'margin-top: 15px; padding: 12px; background: #e8f5e9; border-left: 4px solid #4CAF50; border-radius: 4px; color: #2e7d32; font-size: 13px;';
            successMsg.innerHTML = `<strong>✓ Success!</strong><br>${fillResponse.message}`;
            applyBtn.parentNode.insertBefore(successMsg, applyBtn.nextSibling);
        } else {
            applyBtn.textContent = '⚠ No Fields Found';
            applyBtn.style.background = 'linear-gradient(135deg, #ff9800 0%, #f57c00 100%)';
            
            const warningMsg = document.createElement('div');
            warningMsg.style.cssText = 'margin-top: 15px; padding: 12px; background: #fff3e0; border-left: 4px solid #ff9800; border-radius: 4px; color: #e65100; font-size: 13px;';
            warningMsg.innerHTML = `<strong>⚠ No matching fields found</strong><br>Make sure you're on a job application form page. You can still copy the data manually.`;
            applyBtn.parentNode.insertBefore(warningMsg, applyBtn.nextSibling);
        }
        
        setTimeout(() => {
            applyBtn.textContent = originalText;
            applyBtn.disabled = false;
            applyBtn.style.background = '';
        }, 3000);
    } catch (error) {
        console.error('Error applying form:', error);
        applyBtn.textContent = '✗ Error - Try Again';
        applyBtn.style.background = 'linear-gradient(135deg, #f44336 0%, #d32f2f 100%)';
        applyBtn.disabled = false;
        
        setTimeout(() => {
            applyBtn.textContent = originalText;
            applyBtn.style.background = '';
        }, 3000);
    }
}

// Escape HTML to prevent XSS
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text || '';
    return div.innerHTML;
}

// Parse form data from AI response
function parseFormDataFromAI(aiText) {
    const formData = {
        fullName: '',
        email: '',
        phone: '',
        linkedin: '',
        website: '',
        location: '',
        summary: '',
        experience: '',
        education: '',
        skills: '',
        coverLetter: ''
    };
    
    const lines = aiText.split('\n');
    let currentSection = '';
    let buffer = [];
    
    lines.forEach(line => {
        const lower = line.toLowerCase().trim();
        
        if (lower.includes('full name') || lower.includes('name:')) {
            currentSection = 'fullName';
            const match = line.match(/[:：]\s*(.+)/);
            if (match) formData.fullName = match[1].trim();
        } else if (lower.includes('email')) {
            currentSection = 'email';
            const match = line.match(/[:：]\s*(.+)/);
            if (match) formData.email = match[1].trim();
        } else if (lower.includes('phone') || lower.includes('mobile')) {
            currentSection = 'phone';
            const match = line.match(/[:：]\s*(.+)/);
            if (match) formData.phone = match[1].trim();
        } else if (lower.includes('linkedin')) {
            currentSection = 'linkedin';
            const match = line.match(/[:：]\s*(.+)/);
            if (match) formData.linkedin = match[1].trim();
        } else if (lower.includes('website') || lower.includes('portfolio')) {
            currentSection = 'website';
            const match = line.match(/[:：]\s*(.+)/);
            if (match) formData.website = match[1].trim();
        } else if (lower.includes('location') || lower.includes('city')) {
            currentSection = 'location';
            const match = line.match(/[:：]\s*(.+)/);
            if (match) formData.location = match[1].trim();
        } else if (lower.includes('summary') || lower.includes('objective')) {
            currentSection = 'summary';
            buffer = [];
        } else if (lower.includes('work experience') || lower.includes('experience:')) {
            if (buffer.length && currentSection === 'summary') {
                formData.summary = buffer.join(' ').trim();
            }
            currentSection = 'experience';
            buffer = [];
        } else if (lower.includes('education')) {
            if (buffer.length && currentSection === 'experience') {
                formData.experience = buffer.join('\n').trim();
            }
            currentSection = 'education';
            buffer = [];
        } else if (lower.includes('key skills') || lower.includes('skills:')) {
            if (buffer.length && currentSection === 'education') {
                formData.education = buffer.join('\n').trim();
            }
            currentSection = 'skills';
            buffer = [];
        } else if (line.trim() && currentSection) {
            buffer.push(line.trim());
        }
    });
    
    // Handle remaining buffer
    if (buffer.length) {
        if (currentSection === 'summary') formData.summary = buffer.join(' ').trim();
        else if (currentSection === 'experience') formData.experience = buffer.join('\n').trim();
        else if (currentSection === 'education') formData.education = buffer.join('\n').trim();
        else if (currentSection === 'skills') formData.skills = buffer.join(', ').trim();
    }
    
    return formData;
}

// Process action with Gemini API
async function processWithGemini(action, jobData) {
    const prompt = buildPrompt(action, jobData);
    
    try {
        // Using Gemini 2.5 Flash - fast and efficient model
        const response = await fetch(`https://generativelanguage.googleapis.com/v1/models/gemini-2.5-flash:generateContent?key=${apiKey}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                contents: [{
                    parts: [{
                        text: prompt
                    }]
                }]
            })
        });
        
        if (!response.ok) {
            const errorData = await response.json().catch(() => null);
            const errorMessage = errorData?.error?.message || `HTTP ${response.status}`;
            throw new Error(`API request failed: ${errorMessage}`);
        }
        
        const data = await response.json();
        
        // Check if response has the expected structure
        if (!data.candidates || !data.candidates[0] || !data.candidates[0].content) {
            throw new Error('Invalid API response format');
        }
        
        return data.candidates[0].content.parts[0].text;
        
    } catch (error) {
        console.error('Gemini API Error:', error);
        throw error;
    }
}

// Build prompt based on action type
function buildPrompt(action, jobData) {
    const baseContext = `
Resume:
${resumeText}

Job Information:
Title: ${jobData.title}
Company: ${jobData.company}
Description: ${jobData.description}
Requirements: ${jobData.requirements}
`;
    
    switch (action) {
        case 'job-fit':
            return `${baseContext}

Analyze how well this resume matches the job requirements. Provide:
1. Overall fit percentage
2. Matching skills and experiences
3. Missing skills or qualifications
4. Recommendations for improvement
Please format your response clearly.`;
            
        case 'cover-letter':
            return `${baseContext}

Generate a highly personalized and compelling cover letter for this job application. 

IMPORTANT INSTRUCTIONS:
1. COMPANY & POSITION: Address the letter specifically to ${jobData.company || 'the company'} for the ${jobData.title || 'position'}. Research the company culture if the name is provided.

2. OPENING PARAGRAPH: 
   - Express genuine enthusiasm for the specific role at ${jobData.company || 'this company'}
   - Include a compelling hook that shows you understand the company's mission or the role's importance
   - Start with a strong opening that immediately captures attention

3. BODY PARAGRAPHS (2-3 paragraphs):
   - Match your SPECIFIC experiences from the resume to the job requirements listed above
   - Use concrete examples and achievements from the resume that directly relate to: ${jobData.requirements || 'the job requirements'}
   - Address key responsibilities mentioned in the job description: ${jobData.description}
   - Quantify achievements where possible (percentages, numbers, impact)
   - Show how your background makes you uniquely qualified for THIS specific role

4. COMPANY RESEARCH:
   - Reference specific aspects of the company or role mentioned in the description
   - Show you understand the challenges or opportunities this position addresses
   - Demonstrate cultural fit based on company information in the job posting

5. CLOSING PARAGRAPH:
   - Reiterate enthusiasm for ${jobData.title} at ${jobData.company}
   - Express eagerness to discuss how you can contribute to their specific goals
   - Include a call to action

FORMAT:
- Professional business letter format
- 300-400 words
- Use confident, professional tone
- Include proper salutation and closing
- Make it feel genuine and personal, not generic

The cover letter should read as if it was written specifically for ${jobData.company}'s ${jobData.title} position and could not be used for any other job application.`;
            
        case 'fill-form':
            return `${baseContext}

Extract and format data from the resume to fill a job application form. Provide EXACTLY the following information in this format:

Full Name: [extract from resume]
Email: [extract from resume]
Phone: [extract from resume]
LinkedIn: [extract if available, otherwise leave blank]
Website: [extract if available, otherwise leave blank]
Location: [extract city/state if available]

Summary:
[Write a 2-3 sentence professional summary highlighting key qualifications for this role]

Work Experience:
[List relevant positions with company, title, dates, and 2-3 key achievements for each]

Education:
[List degrees, institutions, and graduation years]

Key Skills:
[List relevant skills as comma-separated values, focusing on those matching the job requirements: ${jobData.requirements}]

IMPORTANT: Format should be clean and ready to paste into form fields. Keep each section concise and relevant to the job posting.`;
            
        default:
            return baseContext;
    }
}

// Show result in display section
function showResult(text, type) {
    const display = document.getElementById('result-display');
    display.innerHTML = `<div class="result-content ${type}">${formatText(text)}</div>`;
    
    // Show copy and download buttons if result is successful
    const copyBtn = document.getElementById('copy-result');
    const downloadBtn = document.getElementById('download-doc');
    
    if (type === 'success') {
        copyBtn.classList.remove('hidden');
        downloadBtn.classList.remove('hidden');
    } else {
        copyBtn.classList.add('hidden');
        downloadBtn.classList.add('hidden');
    }
}

// Format text with line breaks
function formatText(text) {
    return text.replace(/\n/g, '<br>');
}

// Show status message
function showStatus(elementId, message, type) {
    const element = document.getElementById(elementId);
    element.textContent = message;
    element.className = `status-text ${type}`;
}

// Show/hide loading indicator
function showLoading(show) {
    const loading = document.getElementById('loading');
    loading.className = show ? 'loading' : 'loading hidden';
}
