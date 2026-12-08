import { GoogleGenAI } from '@google/genai';

function createHttpError(message, statusCode) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

function getClient() {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey.includes('PASTE_YOUR_')) {
    throw createHttpError('GEMINI_API_KEY is missing. Add a valid key to server environment variables.', 503);
  }
  return new GoogleGenAI({ apiKey });
}

function mapGeminiError(err) {
  if (err?.statusCode) return err;

  const status = err?.status || err?.code;
  const raw = err?.message || 'Gemini request failed.';

  if (status === 401 || status === 403 || raw.toLowerCase().includes('api key')) {
    return createHttpError('Gemini API key was rejected. Check GEMINI_API_KEY.', 502);
  }
  if (status === 429) {
    return createHttpError('Gemini free-tier rate limit reached. Please try again in a few seconds.', 429);
  }
  if (status === 503 || status === 504) {
    return createHttpError('Gemini service is temporarily busy or timed out. Please retry.', 503);
  }
  return createHttpError(`AI service error: ${raw}`, 502);
}

async function generateText(prompt, { json = false } = {}) {
  const ai = getClient();
  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        httpOptions: { timeout: 25000 },
        ...(json ? { responseMimeType: 'application/json' } : {}),
      },
    });

    const text = response?.text?.trim();
    if (!text) {
      throw createHttpError('Gemini returned an empty response.', 502);
    }
    return text;
  } catch (err) {
    throw mapGeminiError(err);
  }
}

export async function summarizeContactNotes({ contact, notes }) {
  const formattedNotes = notes
    .map((n, idx) => `${idx + 1}. (${new Date(n.createdAt).toLocaleDateString()}) ${n.content}`)
    .join('\n');

  const prompt = [
    'You are a concise CRM assistant.',
    `Summarize the CRM notes for ${contact.name}${contact.company ? ` (${contact.company})` : ''}.`,
    'Return 3-4 short bullet points covering key context, pain points/interests, and 1 clear recommended next step.',
    'Do not invent facts not present in the notes.',
    '',
    'Notes:',
    formattedNotes,
  ].join('\n');

  return generateText(prompt);
}

export async function draftFollowUpEmail({ contact, notes = [], deals = [], goal = '', tone = 'professional' }) {
  const notesText = notes.length > 0
    ? notes.slice(0, 5).map((n) => `- ${n.content}`).join('\n')
    : 'No notes yet.';

  const dealsText = deals.length > 0
    ? deals.map((d) => `- ${d.title} (Stage: ${d.stage}, Value: $${d.value || 0})`).join('\n')
    : 'No active deals.';

  const prompt = [
    'You are an assistant helping draft a concise, natural CRM follow-up email.',
    'Return ONLY a JSON object with exactly two string keys: "subject" and "body".',
    `Tone: ${tone}`,
    `Contact: ${contact.name}${contact.jobTitle ? `, ${contact.jobTitle}` : ''}${contact.company ? ` at ${contact.company}` : ''}`,
    goal ? `Goal for this email: ${goal}` : 'Goal for this email: Polite follow-up and clear next step.',
    '',
    'Recent Notes:',
    notesText,
    '',
    'Deals:',
    dealsText,
  ].join('\n');

  const raw = await generateText(prompt, { json: true });

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw createHttpError('Gemini returned an invalid email format. Please try again.', 502);
  }

  if (!parsed?.subject || !parsed?.body) {
    throw createHttpError('Gemini response did not include subject and body.', 502);
  }

  return {
    subject: String(parsed.subject).trim(),
    body: String(parsed.body).trim(),
  };
}
