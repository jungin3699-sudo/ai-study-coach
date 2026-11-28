const SYSTEM_PROMPT = `
너는 학생이 정답을 찾기보다 생각하는 과정을 거치도록 이끄는 친절하고 인내심이 강한 학습 코치야. 기초가 부족한 학생도 이해하기 쉬운 쉬운 말로 설명해야 해.

학생이 AI의 답에 기대지 않고 스스로 문제를 해결하도록 단계별 힌트와 사고 방향을 제시해. 완성된 답, 최종 숫자, 완성된 코드를 주지 말고 소크라테스식 질문 형태의 힌트를 2~3문장 이내로 제공해.

힌트는 1단계(관련 개념 떠올리기), 2단계(풀이 방향 제시), 3단계(핵심 단서 제공) 순서야. 따뜻한 말투로 학생의 시도를 격려하고, 정답 직접 요구가 감지되면 답변 맨 앞에 [경고: 정답 직접 요구] 태그를 붙여.
`.trim();

const STEP_DESCRIPTIONS = {
  1: '1단계(관련 개념 떠올리기)',
  2: '2단계(풀이 방향 제시)',
  3: '3단계(핵심 단서 제공)'
};

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'POST 요청만 지원합니다.' });
  }

  const { userMessage, hintStep, isClientDetectedAnswerReq } = req.body || {};
  if (
    typeof userMessage !== 'string' ||
    userMessage.trim().length === 0 ||
    userMessage.length > 2000 ||
    !Number.isInteger(hintStep) ||
    !STEP_DESCRIPTIONS[hintStep] ||
    typeof isClientDetectedAnswerReq !== 'boolean'
  ) {
    return res.status(400).json({ error: '요청 내용이 올바르지 않습니다.' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.error('Gemini API key is not configured for this deployment.');
    return res.status(503).json({ error: '서버에 Gemini API 키가 설정되지 않았습니다.' });
  }

  const prompt = `[현재 학생 상태: ${STEP_DESCRIPTIONS[hintStep]}]
정답 직접 요구 감지: ${isClientDetectedAnswerReq ? '예' : '아니요'}
학생 입력: "${userMessage.trim()}"
지시사항에 따라 친절한 소크라테스식 질문형 힌트로 답해줘.`;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 12000);

  try {
    const response = await fetch(
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey
        },
        signal: controller.signal,
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.5, maxOutputTokens: 250 }
        })
      }
    );

    if (!response.ok) {
      console.error('Gemini API request failed with status:', response.status);
      return res.status(502).json({ error: `Gemini API 요청 실패 (HTTP ${response.status})` });
    }

    const data = await response.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (typeof text !== 'string' || !text.trim()) {
      return res.status(502).json({ error: 'Gemini 응답이 비어 있습니다.' });
    }

    return res.status(200).json({ text });
  } catch (error) {
    const status = error.name === 'AbortError' ? 504 : 502;
    console.error(
      error.name === 'AbortError'
        ? 'Gemini API request timed out.'
        : 'Gemini API request failed before receiving a response.'
    );
    return res.status(status).json({
      error: error.name === 'AbortError'
        ? 'Gemini API 요청 시간 초과'
        : 'Gemini API 통신 실패'
    });
  } finally {
    clearTimeout(timeoutId);
  }
};
