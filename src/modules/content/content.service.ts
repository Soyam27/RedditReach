import axios from 'axios';
import { ContentPiece } from './content.model';
import { AppError } from '../../middleware/error.middleware';
import { env } from '../../config/env';
import { PostType, PostStatus } from '../../types';

export interface GenerateContentInput {
  workspaceId: string;
  subreddit: string;
  postType: PostType;
  productDescription: string;
  targetAudience?: string;
  campaignId?: string;
  accountId?: string;
  aiModel?: string;
}

function buildPrompt(input: GenerateContentInput): string {
  return `You are an expert Reddit marketer. Create a ${input.postType.replace(/_/g, ' ')} for the subreddit r/${input.subreddit}.

Product/Service: ${input.productDescription}
Target audience: ${input.targetAudience ?? 'general Reddit users'}

Rules:
- Write naturally as a Reddit user, not an advertiser
- Lead with genuine value before any promotion
- Follow subreddit norms
- Keep self-promotion subtle unless it's a direct_promotion post type

Respond with JSON: { "title": "...", "body": "..." }`;
}

async function callDeepSeek(prompt: string, model: string): Promise<{ title: string; body: string }> {
  const resp = await axios.post(
    'https://api.deepseek.com/chat/completions',
    {
      model,
      messages: [{ role: 'user', content: prompt }],
      response_format: { type: 'json_object' },
    },
    {
      headers: { Authorization: `Bearer ${env.DEEPSEEK_API_KEY}` },
      timeout: 30_000,
    },
  );
  return JSON.parse(resp.data.choices[0].message.content);
}

function scoreContent(title: string, body: string): { hqs: number; ads: number } {
  const combined = `${title} ${body}`.toLowerCase();
  let hqs = 70;
  let ads = 30;

  if (body.length > 300) hqs += 10;
  if (body.includes('?')) hqs += 5;
  if (/\b(i|we|my|our)\b/.test(combined)) hqs += 5;
  if (/buy now|click here|limited offer|sign up today/.test(combined)) { hqs -= 20; ads += 20; }
  if (/\[.*\]\(http/.test(body)) ads += 10;

  return { hqs: Math.max(0, Math.min(100, hqs)), ads: Math.max(0, Math.min(100, ads)) };
}

export async function generateContent(input: GenerateContentInput) {
  const model = input.aiModel ?? 'deepseek-chat';
  const prompt = buildPrompt(input);

  let title: string;
  let body: string;

  try {
    ({ title, body } = await callDeepSeek(prompt, model));
  } catch {
    throw new AppError(502, 'AI content generation failed — check your API key and try again');
  }

  const { hqs, ads } = scoreContent(title, body);

  const piece = await ContentPiece.create({
    workspaceId: input.workspaceId,
    accountId: input.accountId,
    campaignId: input.campaignId,
    subreddit: input.subreddit,
    postType: input.postType,
    title,
    body,
    aiModel: model,
    generationPrompt: prompt,
    humanizationQualityScore: hqs,
    aiDetectionScore: ads,
    status: 'draft',
    generatedAt: new Date(),
  });

  return piece;
}

export async function getContent(
  workspaceId: string,
  filters: { status?: PostStatus; subreddit?: string; campaignId?: string },
  page = 1,
  limit = 20,
) {
  const query: any = { workspaceId };
  if (filters.status) query.status = filters.status;
  if (filters.subreddit) query.subreddit = filters.subreddit.toLowerCase();
  if (filters.campaignId) query.campaignId = filters.campaignId;

  const skip = (page - 1) * limit;
  const [content, total] = await Promise.all([
    ContentPiece.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit),
    ContentPiece.countDocuments(query),
  ]);

  return { content, total, page, limit };
}

export async function getContentById(workspaceId: string, id: string) {
  const piece = await ContentPiece.findOne({ _id: id, workspaceId });
  if (!piece) throw new AppError(404, 'Content piece not found');
  return piece;
}

export async function approveContent(workspaceId: string, id: string) {
  const piece = await ContentPiece.findOne({ _id: id, workspaceId });
  if (!piece) throw new AppError(404, 'Content piece not found');
  if (piece.status !== 'draft' && piece.status !== 'pending_approval') {
    throw new AppError(400, 'Only draft or pending_approval content can be approved');
  }
  piece.status = 'approved';
  piece.approvedAt = new Date();
  await piece.save();
  return piece;
}

export async function rejectContent(workspaceId: string, id: string, reason: string) {
  const piece = await ContentPiece.findOne({ _id: id, workspaceId });
  if (!piece) throw new AppError(404, 'Content piece not found');
  piece.status = 'draft';
  piece.rejectionReason = reason;
  await piece.save();
  return piece;
}

export async function deleteContent(workspaceId: string, id: string) {
  const result = await ContentPiece.deleteOne({ _id: id, workspaceId });
  if (result.deletedCount === 0) throw new AppError(404, 'Content piece not found');
}
