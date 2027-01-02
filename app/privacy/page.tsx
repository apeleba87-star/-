import Link from "next/link";

import AnalyticsOptOut from "@/components/analytics/AnalyticsOptOut";
import { POSTHOG_ENABLED, POSTHOG_REGION } from "@/lib/analytics/posthog-config";
import MagamLegalPageShell from "@/components/magam/MagamLegalPageShell";
import { isMagamFromQuery } from "@/lib/magam/brand";
import { SITE_OPERATOR, operatorSupportEmail } from "@/lib/site/operator";
import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "개인정보 처리방침",
  description: "클린아이덱스 개인정보 처리방침",
  path: "/privacy",
});

const EFFECTIVE_DATE = "2027년 1월 2일";
const P = "text-sm leading-relaxed text-slate-700";
const UL = "mt-2 list-inside list-disc space-y-1 text-sm leading-relaxed text-slate-700";
const H3 = "mt-5 text-sm font-semibold text-slate-800";
const A = "font-medium text-slate-800 underline underline-offset-2";

type Props = {
  searchParams: Promise<{ from?: string }>;
};

function PrivacyBody() {
  return (
    <>
      <p className="mb-8 text-sm text-slate-500">
        클린아이덱스(이하 &quot;서비스&quot;)는 개인정보 보호법에 따라 이용자의 개인정보 보호 및 권익을 보장하고자 다음과 같이 개인정보 처리방침을 수립·공개합니다.
      </p>

      <section className="mb-8">
        <h2 className="mb-3 text-lg font-semibold text-slate-800">제1조 (개인정보의 수집 및 이용 목적)</h2>
        <p className="text-sm leading-relaxed text-slate-700">
          서비스는 다음의 목적을 위하여 개인정보를 처리합니다. 처리한 개인정보는 다음의 목적 이외의 용도로는 이용되지 않습니다.
        </p>
        <ul className="mt-2 list-inside list-disc space-y-1 text-sm text-slate-700">
          <li>회원 가입·관리: 회원제 서비스 제공, 본인 확인, 부정 이용 방지</li>
          <li>뉴스레터·데이터랩: 구독 및 콘텐츠 제공</li>
          <li>인력 구인·현장 거래: 구인·구직·매칭, 연락처 등 제공(확정 시에 한함)</li>
          <li>입찰 공고·견적 계산기: 서비스 이용 및 통계</li>
          <li>
            모집 안내(마감링크 등): 도급·구인 등 모집 공고 등록, 모집 안내 노출, 마감 처리 및 공고 상태
            연동
          </li>
          <li>
            모집 정보의 통계·분석: 등록된 모집 정보(지역, 작업 유형, 일정, 금액 등)를 서비스 운영, 지역·업종별
            수요 분석, 통계·리포트 작성, 서비스 개선 목적으로 이용합니다. 이 과정에서 개인을 식별하지 않는
            형태로 집계·통계화할 수 있습니다.
          </li>
          <li>서비스 이용 분석: 방문 통계 작성, 화면과 콘텐츠 개선, 오류 확인</li>
          <li>고객 문의·민원 처리</li>
        </ul>
      </section>

      <section className="mb-8">
        <h2 className="mb-3 text-lg font-semibold text-slate-800">제2조 (수집하는 개인정보 항목)</h2>
        <p className="text-sm leading-relaxed text-slate-700">
          서비스는 서비스 제공에 필요한 최소한의 개인정보를 수집합니다.
        </p>
        <ul className="mt-2 list-inside list-disc space-y-1 text-sm text-slate-700">
          <li>필수: 이메일, 비밀번호(또는 소셜 로그인 시 제공되는 식별자·이메일·닉네임·프로필 사진 등)</li>
          <li>선택: 닉네임, 연락처(인력 구인·현장 거래·모집 안내 이용 시)</li>
          <li>
            모집 공고 이용 시: 연락처, 공고 내용(유형, 지역, 작업 종류, 일정, 금액, 특이사항 등), 마감·연동
            노출 동의 여부 및 시각
          </li>
          <li>자동 수집: 접속 로그, 쿠키, 서비스 이용 기록(접속 IP, 브라우저 정보 등). 자세한 내용은 제6조에 따릅니다.</li>
        </ul>
      </section>

      <section className="mb-8">
        <h2 className="mb-3 text-lg font-semibold text-slate-800">제3조 (개인정보의 보유 및 이용 기간)</h2>
        <p className="text-sm leading-relaxed text-slate-700">
          이용자의 개인정보는 수집·이용 목적이 달성된 후에는 지체 없이 파기합니다. 단, 관계 법령에 따라 보존할 필요가 있는 경우 해당 기간 동안 보관합니다.
        </p>
        <ul className="mt-2 list-inside list-disc space-y-1 text-sm text-slate-700">
          <li>회원 정보: 회원 탈퇴 시까지(관련 법령에 따른 보존 기간이 있으면 해당 기간)</li>
          <li>계약 또는 청약 철회 등에 관한 기록: 5년(전자상거래법)</li>
          <li>소비자 불만 또는 분쟁 처리에 관한 기록: 3년</li>
          <li>접속 로그: 서비스 운영·보안을 위해 필요한 기간</li>
          <li>이용 분석 정보: 제6조에서 정한 기간</li>
        </ul>
      </section>

      <section className="mb-8">
        <h2 className="mb-3 text-lg font-semibold text-slate-800">제4조 (개인정보의 제3자 제공)</h2>
        <p className="text-sm leading-relaxed text-slate-700">
          서비스는 원칙적으로 이용자의 개인정보를 제3자에게 제공하지 않습니다. 다만, 인력 구인·현장 거래
          서비스에서 매칭·확정된 상대방에게 연락처 등이 제공되는 경우, 이용 동의 또는 서비스 이용약관에 따라
          제공할 수 있습니다. 모집 안내(마감링크) 이용 시 이용자가 모집 안내 노출에 동의한 공고는 모집
          안내에 노출될 수 있으며, 마감 시 연락·공고 내용은 모집 목적 범위에서 해당 안내에 반영됩니다.
          법령에 의한 경우(수사·조사 등)에는 해당 기관에 제공될 수 있습니다.
        </p>
      </section>

      <section className="mb-8">
        <h2 className="mb-3 text-lg font-semibold text-slate-800">제5조 (개인정보 처리의 위탁 및 국외 이전)</h2>
        <p className={P}>
          서비스는 원활한 서비스 제공을 위해 다음과 같이 처리 업무를 위탁하며, 수탁자를 관리·감독합니다.
        </p>
        <ul className={UL}>
          <li>Supabase, Inc.: 회원 인증, 데이터베이스 및 파일 보관</li>
          <li>Vercel Inc.: 웹사이트 호스팅</li>
          <li>(주)부트페이: 유료 구독 결제 처리</li>
          <li>Google LLC(Google Analytics), 네이버(주)(네이버 애널리틱스): 방문 통계 분석</li>
          {POSTHOG_ENABLED ? <li>PostHog, Inc.: 서비스 이용 분석</li> : null}
        </ul>

        <h3 className={H3}>이용 분석 정보의 국외 이전</h3>
        <p className={`mt-1 ${P}`}>
          아래 정보는 서비스를 이용할 때 암호화된 네트워크를 통해 수시로 전송됩니다. 제6조의 수집 거부 기능으로
          이전을 거부할 수 있으며, 거부해도 서비스 이용에는 제한이 없습니다.
        </p>
        <ul className={UL}>
          <li>
            Google LLC(미국 등 Google 데이터센터 소재 국가,{" "}
            <a className={A} href="https://support.google.com/policies" target="_blank" rel="noreferrer">문의처</a>
            ): 방문 통계 분석을 위한 제6조의 수집 항목. 보유 기간은 제6조에 따릅니다.
          </li>
          {POSTHOG_ENABLED ? (
            <li>
              PostHog, Inc.({POSTHOG_REGION},{" "}
              <a className={A} href="mailto:privacy@posthog.com">privacy@posthog.com</a>
              ): 서비스 이용 분석을 위한 제6조의 수집 항목. 보유 기간은 제6조에 따릅니다.
            </li>
          ) : null}
        </ul>
      </section>

      <section id="analytics" className="mb-8 scroll-mt-20">
        <h2 className="mb-3 text-lg font-semibold text-slate-800">제6조 (쿠키 및 이용 분석 정보)</h2>
        <p className={P}>
          서비스는 로그인 유지와 이용 분석을 위해 쿠키와 브라우저 저장소를 사용합니다. 이용 분석 정보는
          방문 통계 작성, 화면과 콘텐츠 개선, 오류 확인에 사용합니다.
        </p>

        <h3 className={H3}>수집 항목과 보유 기간</h3>
        <ul className={UL}>
          <li>
            Google Analytics, 네이버 애널리틱스: 방문 페이지, 유입 경로, 기기·브라우저 정보, 대략적인 지역,
            쿠키 식별자, 구매 버튼 클릭 등 이용 기록. Google Analytics의 이용자·이벤트 단위 정보는 최대 14개월
            보관하며, 네이버 애널리틱스는 네이버의 정책에 따릅니다.
          </li>
          {POSTHOG_ENABLED ? (
            <li>
              PostHog: 방문 페이지, 유입 경로, 클릭·스크롤, 화면 이용 과정 기록(세션 녹화), 기기·브라우저 정보,
              접속 IP와 대략적인 지역, 임의로 만든 방문자 식별자. 이용 기록은 최대 1년, 화면 기록은 최대 1개월
              보관합니다. 로그인하지 않은 상태의 공개 콘텐츠 화면에서만 수집하고 회원 정보와 연결하지 않습니다.
              입력창에 적은 내용은 가려서 기록하며, 로그인·마이페이지·문의·구인 화면 등은 수집하지 않습니다.
            </li>
          ) : null}
          <li>
            자체 집계: 구매 버튼과 사이트 내 광고의 노출·클릭 기록, 임의로 만든 방문자·세션 식별자, 브라우저
            정보. 식별자 쿠키는 최대 1년 유지되며, 집계 기록은 통계 목적이 달성될 때까지 보관합니다.
          </li>
        </ul>

        <h3 className={H3}>수집 거부 방법</h3>
        <p className={`mt-1 ${P}`}>
          아래에서 거부하면 이 브라우저의 이용 분석과 방문자 식별자 생성을 중단합니다. 구매 버튼과 광고의
          클릭·노출 횟수는 식별자 없이 집계될 수 있습니다. 브라우저 저장 데이터를 지우거나 다른 기기를 쓰면
          다시 설정해야 합니다.
        </p>
        <AnalyticsOptOut />
        <ul className={UL}>
          <li>Chrome: 설정 → 개인정보 보호 및 보안 → 서드 파티 쿠키 또는 사이트 설정</li>
          <li>Safari: 설정 → 앱 → Safari → 모든 쿠키 차단</li>
          <li>삼성 인터넷: 설정 → 개인정보 보호 및 보안</li>
          <li>
            <a className={A} href="https://tools.google.com/dlpage/gaoptout" target="_blank" rel="noreferrer">
              Google Analytics 차단 브라우저 부가기능
            </a>
          </li>
        </ul>
      </section>

      <section className="mb-8">
        <h2 className="mb-3 text-lg font-semibold text-slate-800">제7조 (정보주체의 권리)</h2>
        <p className="text-sm leading-relaxed text-slate-700">
          이용자는 개인정보주체로서 언제든지 열람·정정·삭제·처리정지를 요구할 수 있으며, 서비스는 이에 대해
          지체 없이 조치합니다. 회원 탈퇴를 통해 삭제를 요청할 수 있습니다. 모집 안내 연동 노출 동의는
          서비스 설정에서 철회할 수 있으며, 철회 이후 등록하는 공고부터 연동 노출이 중단됩니다.
        </p>
      </section>

      <section className="mb-8">
        <h2 className="mb-3 text-lg font-semibold text-slate-800">제8조 (개인정보 보호책임자)</h2>
        <p className="text-sm leading-relaxed text-slate-700">
          서비스는 개인정보 처리에 관한 업무를 총괄하는 개인정보 보호책임자를 두고 있습니다. 개인정보와
          관련한 문의·불만·권리 행사는{" "}
          <Link href="/contact" className="font-medium text-slate-800 underline-offset-2 hover:underline">
            문의
          </Link>
          페이지 또는 아래 연락처로 요청하실 수 있습니다.
        </p>
        <ul className="mt-2 list-inside list-disc space-y-1 text-sm text-slate-600">
          <li>
            개인정보 보호책임자: {SITE_OPERATOR.ceoName} ({SITE_OPERATOR.tradeName})
          </li>
          <li>전화: {SITE_OPERATOR.phoneDisplay}</li>
          <li>
            이메일:{" "}
            <a
              href={`mailto:${operatorSupportEmail()}`}
              className="font-medium text-slate-800 underline-offset-2 hover:underline"
            >
              {operatorSupportEmail()}
            </a>
          </li>
        </ul>
      </section>

      <section className="mb-8">
        <h2 className="mb-3 text-lg font-semibold text-slate-800">제9조 (개인정보 처리방침의 변경)</h2>
        <p className="text-sm leading-relaxed text-slate-700">
          이 개인정보 처리방침은 법령·정책 또는 보안 기술의 변경에 따라 내용이 추가·삭제 및 수정될 수 있습니다. 변경 시 서비스 화면 또는 공지사항을 통해 공지하며, 중요한 변경 시에는 이용자에게 별도로 안내할 수 있습니다.
        </p>
      </section>

      <p className="text-xs text-slate-500">
        시행일: {EFFECTIVE_DATE}
      </p>
    </>
  );
}

export default async function PrivacyPage({ searchParams }: Props) {
  const { from } = await searchParams;
  const fromMagam = isMagamFromQuery(from);

  if (fromMagam) {
    return (
      <MagamLegalPageShell title="개인정보 처리방침">
        <PrivacyBody />
      </MagamLegalPageShell>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <Link href="/" className="mb-6 inline-block text-sm text-blue-600 hover:underline">
        ← 홈
      </Link>
      <h1 className="mb-8 text-2xl font-bold text-slate-900">개인정보 처리방침</h1>
      <PrivacyBody />
    </div>
  );
}
