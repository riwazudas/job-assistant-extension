// content.js - Content script to extract job data from web pages

// Listen for messages from popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'getJobData') {
        const jobData = extractJobData();
        sendResponse({ jobData });
    } else if (request.action === 'fillForm') {
        const result = fillFormFields(request.formData);
        sendResponse({ success: true, filled: result.filled, message: result.message });
    }
    return true;
});

// Extract job data from the current page
function extractJobData() {
    const jobData = {
        title: '',
        company: '',
        description: '',
        requirements: '',
        url: window.location.href
    };
    
    // Try multiple strategies to extract job information
    // This works for most job listing sites
    
    // Strategy 1: Common job board patterns
    jobData.title = extractJobTitle();
    jobData.company = extractCompany();
    jobData.description = extractDescription();
    jobData.requirements = extractRequirements();
    
    return jobData;
}

// Extract job title
function extractJobTitle() {
    const selectors = [
        'h1[class*="job"]',
        'h1[class*="title"]',
        '[data-testid*="job-title"]',
        '[class*="jobTitle"]',
        'h1.job-title',
        'h1',
        '.job-title',
        '[itemprop="title"]'
    ];
    
    for (const selector of selectors) {
        const element = document.querySelector(selector);
        if (element && element.textContent.trim()) {
            return element.textContent.trim();
        }
    }
    
    return document.title || '';
}

// Extract company name
function extractCompany() {
    const selectors = [
        '[class*="company"]',
        '[data-testid*="company"]',
        '[class*="employer"]',
        '.company-name',
        '[itemprop="hiringOrganization"]',
        'a[class*="company"]'
    ];
    
    for (const selector of selectors) {
        const element = document.querySelector(selector);
        if (element && element.textContent.trim()) {
            return element.textContent.trim();
        }
    }
    
    return '';
}

// Extract job description
function extractDescription() {
    const selectors = [
        '[class*="description"]',
        '[class*="job-description"]',
        '[data-testid*="description"]',
        '.description',
        '[itemprop="description"]',
        '#job-description',
        '.job-details'
    ];
    
    for (const selector of selectors) {
        const element = document.querySelector(selector);
        if (element) {
            return cleanText(element.textContent);
        }
    }
    
    // Fallback: get main content
    const main = document.querySelector('main') || document.body;
    return cleanText(main.textContent).substring(0, 3000); // Limit length
}

// Extract requirements
function extractRequirements() {
    const keywords = [
        'requirement',
        'qualification',
        'skill',
        'experience',
        'responsibility',
        'what you',
        'you will',
        'we are looking'
    ];
    
    // Find sections that might contain requirements
    const headings = document.querySelectorAll('h2, h3, h4, strong, b');
    
    for (const heading of headings) {
        const text = heading.textContent.toLowerCase();
        
        if (keywords.some(keyword => text.includes(keyword))) {
            // Get the content after this heading
            let content = '';
            let sibling = heading.nextElementSibling;
            let count = 0;
            
            while (sibling && count < 5) {
                if (sibling.tagName.match(/^H[1-4]$/)) {
                    break; // Stop at next heading
                }
                content += sibling.textContent + '\n';
                sibling = sibling.nextElementSibling;
                count++;
            }
            
            if (content.trim()) {
                return cleanText(content);
            }
        }
    }
    
    return 'Not specified';
}

// Clean and format text
function cleanText(text) {
    return text
        .replace(/\s+/g, ' ')
        .replace(/\n\s*\n/g, '\n')
        .trim();
}

// Fill form fields with provided data
function fillFormFields(formData) {
    let filledCount = 0;
    const filled = [];
    
    // Find all input, textarea, and select fields
    const fields = document.querySelectorAll('input:not([type="hidden"]):not([type="submit"]):not([type="button"]), textarea, select');
    
    fields.forEach(field => {
        const fieldName = (field.name || field.id || field.placeholder || '').toLowerCase();
        const fieldType = field.type || field.tagName.toLowerCase();
        
        let value = null;
        
        // Match field to data
        if (fieldName.includes('name') && !fieldName.includes('company') && !fieldName.includes('user')) {
            value = formData.fullName;
        } else if (fieldName.includes('email') || fieldName.includes('e-mail')) {
            value = formData.email;
        } else if (fieldName.includes('phone') || fieldName.includes('mobile') || fieldName.includes('contact')) {
            value = formData.phone;
        } else if (fieldName.includes('linkedin')) {
            value = formData.linkedin;
        } else if (fieldName.includes('website') || fieldName.includes('portfolio')) {
            value = formData.website;
        } else if (fieldName.includes('city') || fieldName.includes('location') && !fieldName.includes('work')) {
            value = formData.location;
        } else if (fieldName.includes('summary') || fieldName.includes('about') || fieldName.includes('bio')) {
            value = formData.summary;
        } else if (fieldName.includes('experience') && fieldType === 'textarea') {
            value = formData.experience;
        } else if (fieldName.includes('education') && fieldType === 'textarea') {
            value = formData.education;
        } else if (fieldName.includes('skill')) {
            value = formData.skills;
        } else if (fieldName.includes('cover') || fieldName.includes('letter') || fieldName.includes('why')) {
            value = formData.coverLetter;
        }
        
        // Fill the field if we have a value
        if (value && !field.disabled && !field.readOnly) {
            if (fieldType === 'select-one') {
                // For select fields, try to find matching option
                const options = Array.from(field.options);
                const match = options.find(opt => opt.text.toLowerCase().includes(value.toLowerCase()));
                if (match) {
                    field.value = match.value;
                    field.dispatchEvent(new Event('change', { bubbles: true }));
                    filledCount++;
                    filled.push(field.name || field.id || 'unnamed field');
                }
            } else {
                // For input and textarea
                field.value = value;
                field.dispatchEvent(new Event('input', { bubbles: true }));
                field.dispatchEvent(new Event('change', { bubbles: true }));
                filledCount++;
                filled.push(field.name || field.id || 'unnamed field');
                
                // Visual feedback
                field.style.backgroundColor = '#e8f5e9';
                setTimeout(() => {
                    field.style.backgroundColor = '';
                }, 2000);
            }
        }
    });
    
    return {
        filled: filledCount,
        message: filledCount > 0 ? `Successfully filled ${filledCount} field(s): ${filled.join(', ')}` : 'No matching form fields found on this page'
    };
}

// Optional: Highlight the page when data is extracted
function highlightExtraction() {
    const style = document.createElement('style');
    style.textContent = `
        .job-assistant-highlight {
            outline: 2px solid #4CAF50 !important;
            outline-offset: 2px;
        }
    `;
    document.head.appendChild(style);
}
