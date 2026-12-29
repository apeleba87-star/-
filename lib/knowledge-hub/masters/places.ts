import type { MasterEntry } from "@/lib/knowledge-hub/masters/types";

/** 제품 사용처용 장소. 호텔·공장은 분류에만 쓰고 공개 가이드 페이지는 늘리지 않는다. */
export const PLACE_MASTERS: MasterEntry[] = [
  { id: "home", name: "가정집", aliases: ["가정집", "가정", "주택", "가정 욕실", "가정 화장실", "주택 욕실", "주택 화장실", "아파트"] },
  { id: "shop", name: "상가", aliases: ["상가", "매장", "쇼핑몰", "백화점", "대형매장", "쇼룸", "상업시설", "전시장"] },
  { id: "restaurant", name: "식당", aliases: ["식당", "음식점", "레스토랑", "고깃집", "정육점", "중식당", "중국음식점", "치킨전문점", "패스트푸드점", "구내식당", "푸드코트", "카페테리아"] },
  { id: "cafe", name: "카페", aliases: ["카페", "커피숍"] },
  { id: "salon", name: "미용실", aliases: ["미용실", "미용"] },
  { id: "office", name: "사무실", aliases: ["사무실", "오피스", "오피스 빌딩", "회의실"] },
  { id: "hospital", name: "병원", aliases: ["병원", "의원", "의료기관", "요양시설", "동물병원", "약국"] },
  { id: "gym", name: "헬스장", aliases: ["헬스장", "체육관", "체육시설", "골프연습장"] },
  { id: "academy", name: "학원", aliases: ["학원", "강의실"] },
  { id: "school", name: "학교", aliases: ["학교", "급식실", "급식시설", "학교 급식실"] },
  { id: "public", name: "공중", aliases: ["공중", "공공시설", "공공기관", "공중화장실", "공항", "지하철", "터미널", "휴게소", "고속도로 휴게소", "도서관", "영화관", "공연장", "컨벤션센터", "아파트 공용부"] },
  { id: "childcare", name: "어린이시설", aliases: ["어린이시설", "어린이집", "유치원"] },
  { id: "hotel", name: "호텔", aliases: ["호텔", "호텔 객실", "호텔 욕실", "호텔 화장실", "호텔 주방", "호텔 로비", "객실", "연회장"] },
  { id: "factory", name: "공장", aliases: ["공장", "식품가공공장", "식품공장", "식품가공시설", "제조공장", "산업시설", "물류센터", "도축장", "유제품공장", "육류가공공장", "제과공장", "제빵공장", "제과·제빵 작업장"] },
];

export const SPACE_MASTERS: MasterEntry[] = [
  { id: "restroom", name: "화장실·욕실", aliases: ["화장실", "욕실", "화장실·욕실", "공중화장실", "샤워실", "샤워"] },
  { id: "kitchen", name: "주방", aliases: ["주방", "조리실", "조리대", "대형주방", "중앙주방", "탕비실"] },
  { id: "sauna", name: "사우나", aliases: ["사우나"] },
  { id: "pool", name: "수영장", aliases: ["수영장", "대중목욕탕"] },
  { id: "locker", name: "락커·샤워", aliases: ["탈의실", "락커"] },
  { id: "living", name: "거실", aliases: ["거실", "로비"] },
  { id: "windows", name: "창·샷시", aliases: ["유리창", "창틀", "샷시", "외창", "쇼윈도"] },
  { id: "entrance", name: "현관", aliases: ["현관", "출입구", "로비"] },
];

export const PART_MASTERS: MasterEntry[] = [
  { id: "toilet", name: "변기", aliases: ["변기", "좌변기", "양변기"] },
  { id: "urinal", name: "소변기", aliases: ["소변기"] },
  { id: "sink", name: "세면대", aliases: ["세면대", "싱크대", "싱크볼", "스테인리스 싱크대"] },
  { id: "faucet", name: "수전", aliases: ["수전", "수도꼭지"] },
  { id: "mirror", name: "거울", aliases: ["거울"] },
  { id: "shower-booth", name: "샤워부스", aliases: ["샤워부스", "샤워 도어", "샤워부스 유리"] },
  { id: "bathtub", name: "욕조", aliases: ["욕조"] },
  { id: "silicone", name: "실리콘", aliases: ["실리콘"] },
  { id: "grout", name: "줄눈", aliases: ["줄눈", "타일 줄눈", "매지"] },
  { id: "tile", name: "타일", aliases: ["타일", "욕실 타일", "샤워 타일", "내산 타일"] },
  { id: "floor", name: "바닥", aliases: ["바닥", "화장실 바닥", "주방 바닥", "사무실 바닥", "공장 바닥"] },
  { id: "ceiling", name: "천장", aliases: ["천장"] },
  { id: "fan", name: "환풍기", aliases: ["환풍기", "환기구", "환풍구"] },
  { id: "drain", name: "배수구", aliases: ["배수구", "배수관", "하수구", "그리스트랩"] },
  { id: "hood", name: "후드", aliases: ["후드", "레인지 후드", "주방 후드", "배기후드"] },
  { id: "countertop", name: "상판", aliases: ["상판", "조리대", "스테인리스 상판"] },
  { id: "window", name: "유리창", aliases: ["유리창", "외부 유리창"] },
  { id: "carpet", name: "카펫", aliases: ["카펫", "카페트"] },
];

export const JOB_MASTERS: MasterEntry[] = [
  { id: "move-in", name: "입주·이사 청소", aliases: ["입주청소", "입주 청소", "이사청소", "입주·이사 청소", "입주청소 현장", "이사청소 현장"] },
  { id: "handover", name: "준공 청소", aliases: ["준공청소", "준공 청소", "건축마감청소", "건축마감 청소"] },
  { id: "wax-strip", name: "왁스 박리", aliases: ["왁스 박리", "바닥 왁스 박리", "누적 왁스 박리"] },
  { id: "hand-wash", name: "손 세정", aliases: ["손 세정", "식기 손세척"] },
];
