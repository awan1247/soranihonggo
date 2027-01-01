export function SkyAtmosphere() {
  const petals = [
    { top: '6%', left: '-5%', delay: '0s', duration: '19s', kind: 'sakura', size: 13 },
    { top: '18%', left: '-8%', delay: '4.5s', duration: '22s', kind: 'sakura', size: 11 },
    { top: '3%', left: '15%', delay: '8s', duration: '17s', kind: 'leaf', size: 12 },
    { top: '30%', left: '-6%', delay: '2.2s', duration: '21s', kind: 'sakura', size: 14 },
    { top: '12%', left: '35%', delay: '11s', duration: '20s', kind: 'sakura', size: 10 },
    { top: '42%', left: '-7%', delay: '6.8s', duration: '24s', kind: 'leaf', size: 11 },
    { top: '24%', left: '-10%', delay: '13.5s', duration: '18s', kind: 'sakura', size: 12 },
    { top: '8%', left: '-12%', delay: '16s', duration: '23s', kind: 'sakura', size: 13 },
    { top: '52%', left: '-5%', delay: '9.2s', duration: '22s', kind: 'leaf', size: 10 },
    { top: '36%', left: '-9%', delay: '1.1s', duration: '25s', kind: 'sakura', size: 11 },
  ];

  const windStreaks = [
    { top: '16%', width: '160px', delay: '0s', duration: '12s' },
    { top: '38%', width: '220px', delay: '4.2s', duration: '15s' },
    { top: '62%', width: '140px', delay: '8.5s', duration: '13s' },
    { top: '28%', width: '190px', delay: '6.0s', duration: '16s' },
  ];

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      {/* Drifting fluffy clouds */}
      <div
        className="animate-cloud-slow absolute top-[7%] left-0 opacity-75"
        style={{ animationDelay: '-12s' }}
      >
        <div className="relative h-12 w-40 rounded-full bg-white/85 blur-[1px]">
          <div className="absolute -top-6 left-7 h-12 w-16 rounded-full bg-white/90" />
          <div className="absolute -top-9 left-16 h-16 w-20 rounded-full bg-white/90" />
        </div>
      </div>

      <div
        className="animate-cloud-medium absolute top-[21%] left-0 opacity-60"
        style={{ animationDelay: '-28s' }}
      >
        <div className="relative h-9 w-28 rounded-full bg-white/80 blur-[1px]">
          <div className="absolute -top-4 left-5 h-9 w-11 rounded-full bg-white/85" />
          <div className="absolute -top-6 left-11 h-11 w-14 rounded-full bg-white/85" />
        </div>
      </div>

      <div
        className="animate-cloud-slower absolute top-[54%] left-0 opacity-50"
        style={{ animationDelay: '-48s' }}
      >
        <div className="relative h-14 w-48 rounded-full bg-white/75 blur-[2px]">
          <div className="absolute -top-6 left-9 h-14 w-20 rounded-full bg-white/80" />
          <div className="absolute -top-8 left-22 h-16 w-20 rounded-full bg-white/80" />
        </div>
      </div>

      {/* Subtle thin wind streaks */}
      {windStreaks.map((w, idx) => (
        <div
          key={idx}
          className="animate-wind absolute left-0 h-[1.5px] rounded-full bg-gradient-to-r from-transparent via-white/85 to-transparent"
          style={{
            top: w.top,
            width: w.width,
            animationDelay: w.delay,
            animationDuration: w.duration,
          }}
        />
      ))}

      {/* Floating sakura petals & small leaves */}
      {petals.map((p, idx) => (
        <div
          key={idx}
          className="animate-petal absolute"
          style={{
            top: p.top,
            left: p.left,
            animationDelay: p.delay,
            animationDuration: p.duration,
          }}
        >
          {p.kind === 'sakura' ? (
            <span
              className="block rounded-[80%_0_80%_0] bg-gradient-to-br from-[#FFD6E5] to-[#F9B4CD] opacity-85 shadow-sm shadow-pink-200/40"
              style={{ width: p.size, height: p.size * 0.72 }}
            />
          ) : (
            <span
              className="block rounded-[0_80%_0_80%] bg-gradient-to-br from-[#BCEAD5] to-[#7CCFA8] opacity-75"
              style={{ width: p.size, height: p.size * 0.6 }}
            />
          )}
        </div>
      ))}
    </div>
  );
}
