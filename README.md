# 스스로 학습 코치

정적 페이지와 Vercel 서버리스 API로 동작하는 AI 학습 코치입니다. Gemini API 키는 브라우저에 전달하지 않고 서버 환경 변수에서만 읽습니다.

## 배포

1. 이전에 브라우저 코드에 넣었던 Gemini 키를 폐기하고 새 키를 발급합니다.
2. 이 저장소를 Vercel에 가져옵니다.
3. Vercel 프로젝트의 **Settings → Environment Variables**에 새 키를 `GEMINI_API_KEY`로 추가합니다.
4. Gemini 키의 사용량 한도도 설정한 뒤 새 배포를 실행합니다.

Gemini API 키를 HTML, JavaScript, GitHub 저장소 또는 공개 설정에 넣지 마세요. GitHub Pages만으로는 서버 API를 실행할 수 없으므로 이 프로젝트는 Vercel과 같은 서버리스 호스팅이 필요합니다.

## 로컬 실행

Vercel CLI 설치 후 `.env.example`을 `.env`로 복사해 키를 설정하고 `vercel dev`를 실행합니다. `.env`는 Git에 커밋하지 마세요.
