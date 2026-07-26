# 🎯 MAKE 10 ARCADE (10 만들기 마법 수수께끼)

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new)

10을 만드는 연산 능력을 신나게 연습할 수 있는 초단기 미니게임 3종, 숫자 보스전, Firebase 기반 Google/익명 로그인 및 실시간 명예의 전당 랭킹 웹 애플리케이션입니다.

---

## 🌟 주요 기능

- 🃏 **카드 짝 맞추기 (Card Flip Match)**: 25초 동안 합이 10이 되는 짝 카드를 맞추는 카드 게임
- 🫧 **10 버블 Pop**: 25초 동안 화면 위로 떠오르는 버블 중 합이 10이 되는 두 버블을 폭파시키는 게임
- 🎯 **스피드 빈칸 슈터**: 25초 동안 10의 보수를 스피디하게 맞추는 퀴즈 슈팅 게임
- 👹 **숫자 보스 대결 (Boss Raid)**: 100 Gold로 도전! 10문제 연속 격파 및 최단 클리어 소요 시간 측정
- 🏆 **명예의 전당 (Hall of Fame)**:
  - 🪙 **골드 TOP 10**
  - ⭐ **클리어 횟수 TOP 10**
  - ⚡ **보스전 최단 기록 TOP 10**
- 🔥 **Firebase 연동**:
  - **Google 로그인 & 익명 로그인** 지원
  - **Firestore Database**를 활용한 실시간 전 세계 플레이어 랭킹

---

## 🛠️ 기술 스택

- **Frontend**: HTML5, CSS3 (Vanilla Glassmorphism & Neon Design), Modern JavaScript (ES Modules)
- **Build Tool**: Vite
- **Backend / Database**: Firebase (Authentication, Firestore Database)
- **Deployment**: Vercel

---

## 🚀 빠른 시작 (Local Development)

### 1. 패키지 설치
```bash
npm install
```

### 2. 환경 변수 설정 (.env)
루트 디렉토리에 `.env` 파일을 작성합니다 (`.env.example` 참조):
```env
VITE_FIREBASE_API_KEY=your_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id
```
> **참고**: Firebase 키를 입력하지 않더라도 자동으로 LocalStorage 기반 랭킹 모드로 정상 구동됩니다!

### 3. 개발 서버 실행
```bash
npm run dev
```

---

## 🐙 GitHub 업로드 방법

### 1. 로컬 Git 저장소 초기화 및 첫 커밋
```bash
git init
git add .
git commit -m "feat: Initial commit of Make 10 Arcade project"
```

### 2. GitHub 저장소 생성 및 푸시
GitHub 웹사이트에서 새 레포지토리를 만든 후, 다음 명령어로 푸시합니다:
```bash
git branch -M main
git remote add origin https://github.com/사용자이름/make10-arcade.git
git push -u origin main
```

---

## 📐 Vercel 원클릭 배포 가이드

1. [Vercel Dashboard](https://vercel.com/dashboard)에 로그인합니다.
2. **"Add New..."** -> **"Project"**를 선택하고 생성한 GitHub `make10-arcade` 레포지토리를 임포트합니다.
3. Framework Preset에서 **Vite** 선택 (자동 감지됨).
4. **Environment Variables** 탭에 Firebase 환경 변수 (`VITE_FIREBASE_API_KEY` 등)를 등록합니다.
5. **Deploy** 버튼 클릭! 몇 초 후 배포 완료 URL이 생성됩니다.

---

## 📄 라이선스
MIT License
