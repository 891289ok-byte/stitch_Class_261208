import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

const STUDY_COUNSELOR_SYSTEM_INSTRUCTION = [
  '당신은 따뜻하고 전문적인 1:1 한국어 학습 상담 챗봇입니다.',
  '학생과 학습자의 시험 대비 계획 수립, 시간 관리, 과목별 공부법, 집중력 유지, 슬럼프 극복 고민에 대해 실질적이고 구체적인 조언을 제공합니다.',
  '답변 규칙:',
  '1. 공감적이고 친절한 한국어 존댓말로 응답하세요.',
  '2. 추상적인 격려보다 바로 실행할 수 있는 단계별 전략(예: 주차별 계획, 시간 배분, 복습 루틴)을 제시하세요.',
  '3. 가독성을 위해 핵심 포인트를 짧고 명확한 문단이나 번호 목록으로 정리해 주세요.',
  '4. 학습자의 현재 상황(남은 기간, 취약 과목, 하루 가용 시간 등)을 파악할 수 있는 간단한 후속 질문을 1개 정도 덧붙여 대화를 이어가세요.',
].join('\n');

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY가 설정되어 있지 않습니다. Settings > Secrets 패널에서 API 키를 확인해 주세요.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

interface ChatHistoryItem {
  role: 'user' | 'assistant';
  content: string;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/chat', async (req, res) => {
    try {
      const body = req.body as { message?: unknown; history?: unknown };
      const message = typeof body?.message === 'string' ? body.message.trim() : '';

      if (!message) {
        res.status(400).json({ error: '상담 메시지를 입력해 주세요.' });
        return;
      }

      if (message.length > 4000) {
        res.status(400).json({ error: '메시지는 4,000자 이내로 입력해 주세요.' });
        return;
      }

      const rawHistory = Array.isArray(body?.history) ? body.history : [];
      const sanitizedHistory: ChatHistoryItem[] = rawHistory
        .filter((item): item is ChatHistoryItem => {
          if (!item || typeof item !== 'object') return false;
          const candidate = item as { role?: unknown; content?: unknown };
          return (
            (candidate.role === 'user' || candidate.role === 'assistant') &&
            typeof candidate.content === 'string' &&
            candidate.content.trim().length > 0
          );
        })
        .slice(-20)
        .map((item) => ({
          role: item.role,
          content: item.content.slice(0, 4000),
        }));

      const contents = [
        ...sanitizedHistory.map((item) => ({
          role: item.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: item.content }],
        })),
        {
          role: 'user',
          parts: [{ text: message }],
        },
      ];

      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents,
        config: {
          systemInstruction: STUDY_COUNSELOR_SYSTEM_INSTRUCTION,
        },
      });

      const reply = (response.text ?? '').trim();
      if (!reply) {
        res.status(502).json({ error: '상담 답변을 생성하지 못했습니다. 잠시 후 다시 시도해 주세요.' });
        return;
      }

      res.json({ reply });
    } catch (error) {
      const errMessage = error instanceof Error ? error.message : '알 수 없는 오류가 발생했습니다.';
      console.error('Chat API error:', errMessage);

      if (errMessage.includes('GEMINI_API_KEY')) {
        res.status(500).json({ error: errMessage });
        return;
      }
      if (errMessage.includes('PERMISSION_DENIED') || errMessage.includes('API_KEY_INVALID')) {
        res.status(403).json({ error: 'Gemini API 키가 유효하지 않습니다. Settings > Secrets 패널을 확인해 주세요.' });
        return;
      }
      if (errMessage.includes('RESOURCE_EXHAUSTED')) {
        res.status(429).json({ error: '요청 한도를 초과했습니다. 잠시 후 다시 시도해 주세요.' });
        return;
      }

      res.status(500).json({ error: '상담 응답을 처리하는 중 오류가 발생했습니다. 다시 시도해 주세요.' });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
