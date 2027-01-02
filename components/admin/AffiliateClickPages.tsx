export default function AffiliateClickPages({
  title,
  rows,
  limit,
}: {
  title: string;
  rows: { page: string; clicks: number }[];
  limit?: number;
}) {
  const shown = limit ? rows.slice(0, limit) : rows;
  return (
    <section>
      <h2 className="mb-3 text-lg font-semibold text-slate-900">{title}</h2>
      {shown.length === 0 ? (
        <p className="text-sm text-slate-500">데이터 없음</p>
      ) : (
        <div className="max-h-[32rem] overflow-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50">
                <th className="px-4 py-3 font-semibold text-slate-700">페이지</th>
                <th className="px-4 py-3 font-semibold text-slate-700">클릭</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((row) => (
                <tr key={row.page} className="border-b border-slate-100">
                  <td className="break-all px-4 py-2.5 text-slate-700">{row.page}</td>
                  <td className="px-4 py-2.5 tabular-nums text-slate-900">{row.clicks.toLocaleString("ko-KR")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {shown.length < rows.length && (
        <p className="mt-2 text-xs text-slate-500">
          전체 {rows.length}개 중 상위 {shown.length}개
        </p>
      )}
    </section>
  );
}
