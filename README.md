<p align="center">
  <img src="docs/logo.svg" alt="2026 연말 결산 카드 로고" width="120" height="120">
</p>

<h1 align="center">2026 연말 결산 카드</h1>

<p align="center">11개의 질문으로 만드는 내 2026년 스토리와 인스타용 결산 카드</p>

11개의 질문에 답하면 내 2026년이 Wrapped 스타일 스토리로 펼쳐지고, 인스타 스토리·피드에 바로 올릴 수 있는 연말 결산 카드(PNG)를 만들어 주는 웹 서비스예요. 로그인도 서버도 없이 브라우저에서만 동작하고, **모든 답변은 내 기기(localStorage)에만 저장돼요.**

## 스크린샷

앱의 카드 렌더러로 만든 결산 카드 예시예요(예시 답변 기준).

<p align="center">
  <img src="docs/screenshots/card-winter.jpg" alt="겨울밤 테마 스토리 카드" width="200">
  <img src="docs/screenshots/card-sunset.jpg" alt="노을 테마 스토리 카드" width="200">
  <img src="docs/screenshots/card-aurora.jpg" alt="오로라 테마 스토리 카드" width="200">
</p>
<p align="center">
  <img src="docs/screenshots/card-film-feed.jpg" alt="레트로 필름 테마 피드 카드" width="300">
</p>

## 주요 기능

- **한 화면 한 질문**: 한 단어, 키워드 3개(추천 칩 + 직접 입력), 가장 잘한 일, 아쉬운 일, 올해의 소비, 노래/콘텐츠, 장소, 고마운 사람, 점수(1~100 슬라이더 + 이모지 피드백), 2027 다짐 3개, 월별 기분 그래프(점 탭·드래그로 그리기)
  - 진행률 바, 이전/다음, Enter로 다음(한글 IME 조합 중 Enter는 무시), 대부분 건너뛰기 가능
- **자동 저장 & 이어하기**: 입력할 때마다 localStorage에 저장(스키마 버전 관리·값 검증), 다시 열면 이어서 하기 / 처음부터 다시(확인 창)
- **스토리 슬라이드**: 답변에 따라 5~7장 구성, 상단 진행 세그먼트, 탭(좌/우)·스와이프·방향키로 넘기기, 길게 누르기/스페이스로 일시정지, 점수 카운트업·기분 그래프 드로잉·마지막 장 컨페티, 답변 기반 "올해의 타이틀"
- **카드 내보내기**: 스토리 9:16(1080×1920) / 피드 1:1(1080×1080), 테마 5종(겨울밤·노을·민트·레트로 필름·오로라)
  - Canvas 2D로 직접 렌더링(2x 해상도, 한글 어절 단위 줄바꿈·말줄임, 이모지, 웹폰트 로딩 대기)
  - Web Share API(파일 공유) 지원 시 공유하기, 미지원 시 PNG 다운로드, 실패 시 다시 시도 안내
- **디자인/접근성**: 딥 네이비 & 골드 + 엠버/로즈 포인트의 에디토리얼 연말 무드, 필름 그레인, 랜딩에 실제 렌더러로 그린 샘플 카드, 눈 내리는 배경(prefers-reduced-motion 존중), 모바일 퍼스트(360px~데스크톱), 키보드 조작·포커스 표시·aria 라벨
- **오프라인**: 첫 방문 후 서비스 워커가 앱을 캐시해 오프라인에서도 동작

## 기술 스택

Next.js (App Router, 정적 빌드) · TypeScript · Tailwind CSS v4 · lucide-react · next/font(Noto Sans KR, Black Han Sans, Instrument Serif — 빌드 시 셀프 호스팅)

## 로컬 실행

```bash
npm install
npm run dev
```

브라우저에서 http://localhost:3000 을 열면 돼요.

```bash
npm run build   # 프로덕션 빌드
npm run lint    # 린트
```

## Vercel 배포

1. 이 폴더를 GitHub 저장소에 올려요.
2. [Vercel](https://vercel.com)에서 **Add New → Project → Import**로 저장소를 선택해요.
3. Framework Preset은 **Next.js로 자동 감지**돼요. 빌드 설정은 기본값 그대로 두면 돼요.
4. **환경 변수는 필요 없어요.** Deploy를 누르면 끝!

## 폴더 구조

```
app/            레이아웃·메타데이터·아이콘·매니페스트
components/     랜딩, 질문(Quiz/QuestionFields), 스토리(StoryViewer), 카드(CardStudio), 배경 효과
lib/            상태 저장(store), 질문 정의, 분석(타이틀·통계), 테마, 캔버스 카드 렌더러
public/sw.js    오프라인 캐시용 서비스 워커
```
