import { GoogleGenerativeAI } from '@google/generative-ai';
import { PostStatus } from '@prisma/client';
import { prisma } from '../prisma/client';
import { checkBannedClaims } from './claimChecker.service';
import {
  GenerateContentInput,
  RegenerateContentInput,
} from '../validators/content.validator';

export interface GeneratedContentPayload {
  caption: string;
  hashtags: string[];
  cta: string;
}

const SYSTEM_PROMPT = `You are a social media copywriter.
Strict rules:
1. Do NOT make unverifiable or absolute claims (e.g., "#1", "number one", "guaranteed", "best in the world", "100% effective", "risk-free", or medical/health/financial claims).
2. Use ONLY the provided businessName, industry, topic, targetAudience, tone, and platform as context. Do NOT invent or hallucinate awards, statistics, certifications, or facts not provided by the user.
3. Return valid JSON with keys: "caption" (string), "hashtags" (array of 3 to 5 hashtag strings starting with #), and "cta" (string).`;

const buildMockContent = (
  input: GenerateContentInput,
  isRegenerate = false,
): GeneratedContentPayload => {
  const tagBase = input.industry.replace(/[^a-zA-Z0-9]/g, '') || 'Business';
  const topicTag = input.topic.replace(/[^a-zA-Z0-9]/g, '').slice(0, 20) || 'Updates';
  const prefix = isRegenerate ? 'Fresh perspective: ' : '';

  return {
    caption: `${prefix}${input.businessName} is sharing insights on ${input.topic} tailored for ${input.targetAudience} in a ${input.tone} voice.`,
    hashtags: [`#${tagBase}`, `#${topicTag}`, `#${input.platform.toLowerCase()}`, '#SocialAI'],
    cta: `Learn more about ${input.topic} with ${input.businessName} today.`,
  };
};

const callLlm = async (
  input: GenerateContentInput,
  previousOutput?: RegenerateContentInput['previousOutput'],
): Promise<GeneratedContentPayload> => {
  const apiKey = process.env.AI_API_KEY?.trim();
  if (!apiKey) {
    return buildMockContent(input, Boolean(previousOutput));
  }

  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({
    model: 'gemini-3.8-flash',
    systemInstruction: SYSTEM_PROMPT,
    generationConfig: {
      responseMimeType: 'application/json',
    },
  });

  const userPrompt = previousOutput
    ? `Create a fresh variation for ${input.platform}.
Business Name: ${input.businessName}
Industry: ${input.industry}
Topic: ${input.topic}
Target Audience: ${input.targetAudience}
Tone: ${input.tone}
Previous Output: ${JSON.stringify(previousOutput)}
Provide a different angle while keeping the same rules.`
    : `Create a social media post for ${input.platform}.
Business Name: ${input.businessName}
Industry: ${input.industry}
Topic: ${input.topic}
Target Audience: ${input.targetAudience}
Tone: ${input.tone}`;

  const result = await model.generateContent(userPrompt);
  const raw = result.response.text() || '{}';
  const parsed = JSON.parse(raw) as Partial<GeneratedContentPayload>;

  return {
    caption: parsed.caption || '',
    hashtags: Array.isArray(parsed.hashtags) ? parsed.hashtags.slice(0, 5) : [],
    cta: parsed.cta || '',
  };
};

const resolveBusinessProfileId = async (
  userId: string,
  input: GenerateContentInput,
): Promise<string> => {
  if (input.businessProfileId) {
    return input.businessProfileId;
  }

  const existing = await prisma.businessProfile.findFirst({
    where: { userId, name: input.businessName },
    select: { id: true },
  });
  if (existing) {
    return existing.id;
  }

  const created = await prisma.businessProfile.create({
    data: {
      userId,
      name: input.businessName,
      industry: input.industry,
      targetAudience: input.targetAudience,
    },
    select: { id: true },
  });

  return created.id;
};

export const generateAndSaveDraft = async (
  userId: string,
  input: GenerateContentInput,
  previousOutput?: RegenerateContentInput['previousOutput'],
) => {
  const generated = await callLlm(input, previousOutput);
  const fullText = `${generated.caption}\n\n${generated.cta}\n\n${generated.hashtags.join(' ')}`;
  const claimCheck = checkBannedClaims(fullText);

  const businessProfileId = await resolveBusinessProfileId(userId, input);

  const draft = await prisma.contentDraft.create({
    data: {
      businessProfileId,
      platform: input.platform,
      prompt: input.topic,
      caption: fullText,
      status: PostStatus.PENDING_APPROVAL,
    },
  });

  return {
    draftId: draft.id,
    status: draft.status,
    content: generated,
    flagged: claimCheck.flagged,
    flaggedReasons: claimCheck.flaggedReasons,
  };
};
