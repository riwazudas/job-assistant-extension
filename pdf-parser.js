// pdf-parser.js - PDF text extraction using PDF.js

// Extract text from PDF file
async function extractTextFromPDF(file) {
    try {
        // Check if PDF.js is loaded
        if (typeof window.pdfjsLib === 'undefined') {
            throw new Error('PDF.js library not loaded. Please paste your resume text instead.');
        }
        
        // Configure PDF.js
        window.pdfjsLib.GlobalWorkerOptions.workerSrc = 
            'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
        
        const arrayBuffer = await file.arrayBuffer();
        const loadingTask = window.pdfjsLib.getDocument({ data: arrayBuffer });
        const pdf = await loadingTask.promise;
        
        let fullText = '';
        
        // Extract text from each page
        for (let i = 1; i <= pdf.numPages; i++) {
            const page = await pdf.getPage(i);
            const textContent = await page.getTextContent();
            
            // Combine text items with spaces and preserve line breaks
            const pageText = textContent.items
                .map(item => item.str)
                .join(' ')
                .replace(/\s+/g, ' ');
            
            fullText += pageText + '\n\n';
        }
        
        const result = fullText.trim();
        
        if (!result || result.length < 50) {
            throw new Error('PDF appears to be empty or scanned. Please copy and paste the text manually.');
        }
        
        return result;
        
    } catch (error) {
        console.error('PDF parsing error:', error);
        
        // More specific error messages
        if (error.message.includes('library not loaded')) {
            throw error;
        } else if (error.message.includes('Invalid PDF')) {
            throw new Error('Invalid or corrupted PDF file. Please try pasting the text instead.');
        } else if (error.message.includes('empty or scanned')) {
            throw error;
        } else {
            throw new Error('Failed to parse PDF. If it\'s a scanned document, please copy and paste the text manually.');
        }
    }
}
