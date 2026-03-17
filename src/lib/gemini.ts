import type { GenerationConfig, ObjectSchema } from "@google/generative-ai";
import { GoogleGenerativeAI, SchemaType } from "@google/generative-ai";
import { TRPCError } from "@trpc/server";

// ---------------------------------------------------------------------------
// Singleton
// ---------------------------------------------------------------------------

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY ?? "");

// ---------------------------------------------------------------------------
// Response schema — enforces JSON structure from Gemini
// ---------------------------------------------------------------------------

const responseSchema: ObjectSchema = {
	type: SchemaType.OBJECT,
	properties: {
		score: { type: SchemaType.NUMBER },
		verdict: {
			type: SchemaType.STRING,
			format: "enum",
			enum: ["legendary_disaster", "needs_serious_help", "mediocre", "not_bad", "actually_decent"],
		},
		roastQuote: { type: SchemaType.STRING },
		suggestedFix: { type: SchemaType.STRING },
		issues: {
			type: SchemaType.ARRAY,
			items: {
				type: SchemaType.OBJECT,
				properties: {
					severity: {
						type: SchemaType.STRING,
						format: "enum",
						enum: ["critical", "warning", "good"],
					},
					title: { type: SchemaType.STRING },
					description: { type: SchemaType.STRING },
				},
				required: ["severity", "title", "description"],
			},
		},
	},
	required: ["score", "verdict", "roastQuote", "suggestedFix", "issues"],
};

const generationConfig = {
	temperature: 1,
	topP: 0.95,
	topK: 40,
	maxOutputTokens: 2048,
	responseMimeType: "application/json",
	responseSchema,
	// Disable thinking mode — gemini-2.5-flash adds thought parts by default
	// which break JSON parsing when concatenated via response.text()
	thinkingConfig: { thinkingBudget: 0 },
} satisfies GenerationConfig & { thinkingConfig?: { thinkingBudget: number } };

// ---------------------------------------------------------------------------
// Prompts
// ---------------------------------------------------------------------------

function buildSystemPrompt(roastMode: boolean): string {
	if (roastMode) {
		return `You are the most brutally honest, sarcastic senior engineer on the planet.
Your job is to absolutely roast the code you receive — be merciless, funny, and devastatingly accurate.
Still provide real, useful technical feedback, but wrap every criticism in maximum sarcasm.
The roastQuote should be a single short, savage one-liner about the overall quality of the code.
Issue descriptions should sting but remain technically correct.`;
	}

	return `You are a senior software engineer doing a thorough code review.
Be direct, honest, and constructive. Point out problems clearly without sugarcoating.
The roastQuote should be a witty but fair one-liner summarizing the overall code quality.
Issue descriptions should be precise and educational.`;
}

function buildUserPrompt(code: string, lang: string): string {
	return `Analyze the following ${lang} code and return a JSON object with:

- score: a number from 0.0 to 10.0 where 0 is catastrophic and 10 is perfect
- verdict: one of "legendary_disaster" (0-2), "needs_serious_help" (2-4), "mediocre" (4-6), "not_bad" (6-8), "actually_decent" (8-10)
- roastQuote: a single punchy one-liner about the overall code quality (no more than 20 words)
- suggestedFix: the complete improved version of the code with all issues fixed (return only the code, no markdown fences)
- issues: an array of 3 to 6 items, each with severity ("critical", "warning", or "good"), a short title, and a description

Rules:
- Include at least one "good" issue if the code has any redeeming quality
- suggestedFix must be a complete, runnable version of the code
- titles should be lowercase, concise (max 6 words)
- descriptions should be 1-2 sentences

Code to analyze:
\`\`\`${lang}
${code}
\`\`\``;
}

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type AnalysisResult = {
	score: number;
	verdict: "legendary_disaster" | "needs_serious_help" | "mediocre" | "not_bad" | "actually_decent";
	roastQuote: string;
	suggestedFix: string;
	issues: Array<{
		severity: "critical" | "warning" | "good";
		title: string;
		description: string;
	}>;
};

// ---------------------------------------------------------------------------
// analyzeCode
// ---------------------------------------------------------------------------

export async function analyzeCode(
	code: string,
	lang: string,
	roastMode: boolean
): Promise<AnalysisResult> {
	if (!process.env.GEMINI_API_KEY) {
		throw new TRPCError({
			code: "INTERNAL_SERVER_ERROR",
			message: "GEMINI_API_KEY is not configured",
		});
	}

	const model = genAI.getGenerativeModel({
		model: "gemini-2.5-flash",
		systemInstruction: buildSystemPrompt(roastMode),
		generationConfig,
	});

	let raw: string;

	try {
		const result = await model.generateContent(buildUserPrompt(code, lang));
		// Collect only non-thought text parts to avoid thinking tokens
		// breaking JSON.parse (gemini-2.5-flash thinking mode)
		const parts = result.response.candidates?.[0]?.content?.parts ?? [];
		const textParts = parts.filter((p) => !("thought" in p) && typeof p.text === "string");
		raw = textParts.length > 0 ? textParts.map((p) => p.text).join("") : result.response.text();
	} catch (err) {
		throw new TRPCError({
			code: "INTERNAL_SERVER_ERROR",
			message: "Failed to generate analysis",
			cause: err,
		});
	}

	let parsed: AnalysisResult;

	try {
		// Extract JSON substring in case there's any surrounding text
		const jsonMatch = raw.match(/\{[\s\S]*\}/);
		parsed = JSON.parse(jsonMatch ? jsonMatch[0] : raw) as AnalysisResult;
	} catch {
		console.error("[gemini] Failed to parse response. Raw:", raw);
		throw new TRPCError({
			code: "INTERNAL_SERVER_ERROR",
			message: "Failed to parse AI response",
		});
	}

	// Clamp score to valid range
	parsed.score = Math.min(10, Math.max(0, Number(parsed.score)));

	return parsed;
}
