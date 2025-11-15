# Claude AI Integration for Interview Questions

This application uses Anthropic's Claude API to dynamically generate interview questions based on job descriptions.

## Setup

1. **Get a Claude API Key**
   - Go to [Anthropic Console](https://console.anthropic.com/)
   - Sign up or log in
   - Navigate to API Keys section
   - Create a new API key

2. **Configure the API Key**
   - Copy your API key
   - Open `.env` file in the project root
   - Set the `VITE_CLAUDE_API_KEY` variable:
     ```env
     VITE_CLAUDE_API_KEY=sk-ant-api03-xxxxxxxxxxxxx
     ```

3. **Restart Development Server**
   - Stop the current development server (Ctrl+C)
   - Run `npm run dev` or `bun run dev` again

## How It Works

### Question Generation Flow

1. **Candidate Applies for Job**
   - When a candidate applies through `JobDetails.tsx`, the job information is stored in localStorage:
     - Job Title
     - Job Description
     - Job Posting ID

2. **Interview Page Loads**
   - `AIInterview.tsx` reads the job details from localStorage
   - Calls `generateInterviewQuestions()` from `claudeService.ts`

3. **Claude API Call**
   - Sends job title and description to Claude API
   - Claude analyzes the job requirements
   - Generates 6 tailored interview questions

4. **Questions Display**
   - Generated questions are displayed in the interview sidebar
   - Questions are specific to the job requirements and skills mentioned
   - Mix of technical, behavioral, and situational questions

### Fallback Mechanism

If Claude API fails or API key is not configured:
- System uses default interview questions
- Toast notification informs the user
- Interview proceeds normally with standard questions

## Example Output

For a "Senior Full Stack Developer" position requiring React, Node.js, and team leadership:

```
1. Tell me about yourself and why you're interested in the Senior Full Stack Developer position.
2. Can you describe your experience building full-stack applications with React and Node.js?
3. How have you approached leading and mentoring junior developers on your team?
4. Describe a complex technical problem you solved in a production environment.
5. What's your approach to ensuring code quality and maintainability in a fast-paced environment?
6. Where do you see yourself growing in the next 5 years as a technical leader?
```

## API Usage

- **Model**: Claude 3.5 Sonnet (claude-3-5-sonnet-20241022)
- **Max Tokens**: 1024
- **Cost**: ~$0.003 per request (varies by usage)
- **Response Time**: 1-3 seconds typically

## Files Modified

- `src/services/claudeService.ts` - Claude API integration service
- `src/pages/AIInterview.tsx` - Interview page with question generation
- `src/pages/JobDetails.tsx` - Stores job info in localStorage
- `.env` - Configuration file for API key

## Troubleshooting

### Questions not generating?
1. Check if `VITE_CLAUDE_API_KEY` is set in `.env`
2. Verify the API key is valid in Anthropic Console
3. Check browser console for error messages
4. Ensure you have API credits available

### Using default questions?
- If Claude API is unavailable, the system automatically falls back to standard questions
- This ensures interviews can proceed without interruption

## Security Notes

- Never commit `.env` file to version control
- API key is only used in the browser (client-side)
- Consider moving to backend API for production use
- Monitor your API usage in Anthropic Console
