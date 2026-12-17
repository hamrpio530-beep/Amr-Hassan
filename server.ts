import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

function getAiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

const app = express();
app.use(express.json({ limit: '4mb' }));

app.post('/api/ai/translate', async (req, res) => {
  try {
    const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    if (!text) {
      res.status(400).json({ error: 'النص المطلوب ترجمته غير موجود.' });
      return;
    }

    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'خدمة الترجمة بالذكاء الاصطناعي غير متاحة حالياً. تأكد من إعداد GEMINI_API_KEY في الإعدادات.',
      });
      return;
    }

    const interaction = await ai.interactions.create({
      model: 'gemini-4-hydrogen',
      input: text.slice(0, 2000),
      system_instruction:
        'أنت مترجم علمي وأكاديمي محترف. ترجم الكلمة أو الجملة التالية إلى اللغة العربية ترجمة دقيقة وواضحة ومباشرة مع ذكر المعنى العلمي أو الطبي إن وجد، في سطرين أو ثلاثة فقط بدون مقدمات.',
      generation_config: { thinking_level: 'low' },
      store: false,
    });

    res.json({ translation: interaction.output_text?.trim() || 'تعذرت الترجمة.' });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'حدث خطأ أثناء الترجمة.';
    res.status(500).json({ error: message });
  }
});

app.post('/api/ai/explain', async (req, res) => {
  try {
    const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    if (!text) {
      res.status(400).json({ error: 'النص المطلوب شرحه غير موجود.' });
      return;
    }

    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'خدمة الشرح بالذكاء الاصطناعي غير متاحة حالياً. تأكد من إعداد GEMINI_API_KEY في الإعدادات.',
      });
      return;
    }

    const interaction = await ai.interactions.create({
      model: 'gemini-4-hydrogen',
      input: text.slice(0, 4000),
      system_instruction:
        'أنت أستاذ جامعي يشرح لطلابه بأسلوب سهل ومبسط باللغة العربية (بإشراف Dr. Amr Hassan). اشرح النص التالي في ثلاث نقاط مرتبة وواضحة: 1) الترجمة والمعنى العام، 2) الشرح المبسط، 3) مثال عملي أو حيلة سريعة للحفظ. اجعل الرد مركزاً ومباشراً.',
      generation_config: { thinking_level: 'low' },
      store: false,
    });

    res.json({ explanation: interaction.output_text?.trim() || 'تعذر توليد الشرح.' });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'حدث خطأ أثناء الشرح.';
    res.status(500).json({ error: message });
  }
});

app.post('/api/ai/quiz', async (req, res) => {
  try {
    const title = typeof req.body?.title === 'string' ? req.body.title.trim() : 'محاضرة';
    const content = typeof req.body?.content === 'string' ? req.body.content.trim() : '';
    if (!content) {
      res.status(400).json({ error: 'لا يوجد نص كافٍ لتوليد الاختبار.' });
      return;
    }

    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'مفتاح الذكاء الاصطناعي غير متوفر لتوليد الأسئلة.',
      });
      return;
    }

    const interaction = await ai.interactions.create({
      model: 'gemini-4-hydrogen',
      input: `عنوان المحاضرة: ${title}\n\nمحتوى المحاضرة:\n${content.slice(0, 14000)}`,
      system_instruction:
        'أنت أستاذ جامعي تضع أسئلة اختيار من متعدد دقيقة ومفيدة لاختبار فهم الطالب لمحتوى المحاضرة. أنشئ 5 أسئلة اختيار من متعدد باللغة العربية (مع الإبقاء على المصطلحات العلمية الإنجليزية كما هي داخل السؤال أو الخيارات عند الحاجة). كل سؤال له 4 خيارات وإجابة صحيحة واحدة وتفسير مختصر في سطر واحد.',
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            questions: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  question: { type: 'string' },
                  options: {
                    type: 'array',
                    items: { type: 'string' },
                  },
                  correctIndex: { type: 'integer' },
                  rationale: { type: 'string' },
                },
                required: ['question', 'options', 'correctIndex', 'rationale'],
              },
            },
          },
          required: ['questions'],
        },
      },
    });

    const raw = interaction.output_text?.trim() || '{"questions":[]}';
    const parsed = JSON.parse(raw);
    const questions = Array.isArray(parsed?.questions) ? parsed.questions : [];
    res.json({ questions });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'تعذر توليد الاختبار بالذكاء الاصطناعي.';
    res.status(500).json({ error: message });
  }
});

async function startServer() {
  if (!isProduction) {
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

startServer();
