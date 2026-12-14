export type QuestionId =
  | "word"
  | "keywords"
  | "proud"
  | "regret"
  | "purchase"
  | "content"
  | "place"
  | "thanks"
  | "score"
  | "resolutions"
  | "mood";

export interface QuestionMeta {
  id: QuestionId;
  emoji: string;
  title: string;
  subtitle: string;
}

export const QUESTIONS: QuestionMeta[] = [
  { id: "word", emoji: "✍️", title: "올해를 한 단어로 표현한다면?", subtitle: "가장 먼저 떠오르는 단어가 정답이에요." },
  { id: "keywords", emoji: "🏷️", title: "올해의 키워드 3개를 골라 주세요", subtitle: "고르거나 직접 써도 돼요. 최대 3개까지." },
  { id: "proud", emoji: "🏆", title: "올해 가장 잘한 일은 뭐였나요?", subtitle: "작은 일이어도 충분해요. 스스로 칭찬해 주세요." },
  { id: "regret", emoji: "🌧️", title: "조금 아쉬웠던 일도 있었나요?", subtitle: "카드에는 들어가지 않아요. 나만 보는 회고예요." },
  { id: "purchase", emoji: "🛍️", title: "올해 가장 잘 산 것은?", subtitle: "돈이 아깝지 않았던 바로 그 소비." },
  { id: "content", emoji: "🎧", title: "올해를 함께한 노래나 콘텐츠는?", subtitle: "가장 많이 듣고, 보고, 읽은 것 하나." },
  { id: "place", emoji: "📍", title: "올해의 장소는 어디인가요?", subtitle: "여행지도, 단골 카페도, 내 방 책상도 좋아요." },
  { id: "thanks", emoji: "💌", title: "올해 고마웠던 사람이 있나요?", subtitle: "카드에 남을 수 있으니 이니셜이나 애칭을 추천해요." },
  { id: "score", emoji: "💯", title: "올해의 나에게 점수를 준다면?", subtitle: "너무 엄격하지 않게, 다정하게 매겨 주세요." },
  { id: "resolutions", emoji: "🎯", title: "2027년의 다짐 3가지", subtitle: "거창하지 않아도 괜찮아요. 하나만 써도 돼요." },
  { id: "mood", emoji: "📈", title: "올해 기분 그래프를 그려 볼까요?", subtitle: "달마다 점을 눌러 그 달의 기분을 골라 주세요." },
];

export const WORD_SUGGESTIONS = ["성장", "버티기", "도약", "롤러코스터", "쉼표", "도전", "사랑", "회복", "시작", "갓생"];

export const KEYWORD_POOL = [
  "이직",
  "운동",
  "여행",
  "연애",
  "독서",
  "재테크",
  "이사",
  "덕질",
  "공부",
  "건강",
  "새로운취미",
  "자격증",
  "반려동물",
  "졸업",
  "취업",
  "결혼",
  "다이어트",
  "사이드프로젝트",
  "가족",
  "번아웃",
  "명상",
  "러닝",
];

export const PLACEHOLDERS = {
  word: "예) 도약",
  proud: "예) 미루던 운동을 6개월째 하고 있어요",
  regret: "예) 연락이 뜸해진 친구에게 먼저 못 다가간 것",
  purchase: "예) 출퇴근을 바꿔 준 노이즈캔슬링 이어폰",
  content: "예) 매일 아침 듣던 그 플레이리스트",
  place: "예) 혼자 다녀온 제주 동쪽 바다",
  thanksName: "예) J, 엄마, 팀장님 K",
  thanksMessage: "예) 힘들 때 말없이 밥 사 줘서 고마워",
  resolutions: ["예) 주 3회 운동하기", "예) 책 12권 읽기", "예) 나에게 더 다정하기"],
};
