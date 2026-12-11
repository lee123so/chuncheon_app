/** 홈 맨 위: 청년회 푯대 말씀 */
export default function VerseCard() {
  return (
    <section className="relative overflow-hidden rounded-[24px] bg-gradient-to-br from-[#2B6CD4] via-[#14509F] to-[#002E62] px-5 py-6 text-white">
      {/* 은은한 빛 번짐 */}
      <div
        aria-hidden
        className="pointer-events-none absolute -right-10 -top-12 size-48 rounded-full bg-white/10 blur-2xl"
      />
      <p className="relative text-[13px] font-medium text-white/70">
        청년회 푯대 말씀
      </p>
      <p className="relative mt-3 text-[21px] font-bold leading-snug tracking-[-0.02em]">
        여호와께서 너를 축복하시고
        <br />
        지키시기 원하노라.
      </p>
      <p className="relative mt-3 text-[14px] font-medium text-white/70">
        민수기 6:24
      </p>
    </section>
  );
}
