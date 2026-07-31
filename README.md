# 인창고등학교 분실물 센터

인창고등학교 학생들이 분실물과 습득물을 등록하고 찾을 수 있는 웹 서비스입니다.😊

## 주요 기능

- **Google 계정 로그인** — `@inchang.hs.kr` 학교 계정으로만 접근 가능
- **분실물 / 습득물 등록** — 사진, 카테고리, 장소, 날짜, 연락처 포함
- **실시간 목록** — Firebase Firestore 실시간 동기화
- **필터 및 검색** — 유형(분실/습득), 카테고리, 진행 상태, 키워드 검색
- **작성자 권한** — 본인이 등록한 게시글만 삭제 및 해결 처리 가능
- **해결 처리** — 해결됨으로 변경 시 게시글은 목록에 남고, 더 이상 필요 없는 이미지는 자동 삭제 (게시글 삭제 시에는 이미지까지 함께 삭제)

## 기술 스택

| 분류         | 기술                             |
| ------------ | -------------------------------- |
| 프레임워크   | React 18 + Vite                  |
| 데이터베이스 | Firebase Firestore               |
| 파일 저장    | Firebase Storage                 |
| 인증         | Firebase Authentication (Google) |
| 스타일       | CSS (Noto Sans KR)               |

## 시작하기

### 1. 의존성 설치

```bash
npm install
```

### 2. 환경 변수 설정

프로젝트 루트에 `.env` 파일을 생성하고 Firebase 프로젝트 설정값을 입력합니다.

```
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
```

### 3. Firebase 설정

Firebase 콘솔에서 아래 항목을 활성화해야 합니다.

- **Authentication** → Sign-in method → Google 활성화
- **Authentication** → Settings → Authorized domains에 개발 도메인 추가
- **Firestore Database** 생성
- **Storage** 생성

### 4. 개발 서버 실행

```bash
npm run dev
```

## 카테고리

전자기기 · 가방/지갑 · 의류 · 문구류 · 스포츠용품 · 기타

---

Copyright ⓒ hyewon_han All Rights Reserved
