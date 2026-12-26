// Penampang graving dock: air laut masuk, lalu kapal terangkat dari ganjalnya.
// Jalan sekali waktu halaman login dibuka (animasinya di index.css, bagian "Dock").
// Murni hiasan, jadi disembunyikan dari pembaca layar.
export default function DockScene() {
  return (
    <svg className="dock" viewBox="0 0 800 300" aria-hidden="true" focusable="false">
      <defs>
        <clipPath id="basin">
          <path d="M40 110H700V260H100V210H70V160H40Z" />
        </clipPath>
      </defs>

      {/* Tanah, lalu kolam dock yang digali di dalamnya (dindingnya berundak) */}
      <path fill="#0e3660" d="M0 110H800V300H0Z" />
      <path fill="#0b1f33" d="M40 110H700V260H100V210H70V160H40Z" />

      {/* Ganjal lunas */}
      <g fill="#8fa3b8">
        {[170, 235, 300, 365, 430, 495, 560].map((x) => (
          <rect key={x} x={x} y="246" width="22" height="14" />
        ))}
      </g>

      {/* Kapal ferry (KMP), digambar pada posisi terapung */}
      <g className="dock-ship">
        <path fill="#dfe7ef" d="M250 62H520V84H250Z" />
        <path fill="#fff" d="M290 42H500V62H290Z" />
        <path fill="#c9974c" d="M330 22H364V42H330Z" />
        <g fill="#14487a">
          {[304, 328, 352, 376, 400, 424, 448].map((x) => (
            <rect key={x} x={x} y="48" width="14" height="7" />
          ))}
          {[268, 300, 332, 364, 396, 428, 460, 492].map((x) => (
            <rect key={x} x={x} y="69" width="18" height="8" />
          ))}
        </g>
        <path fill="#fff" d="M132 84H640L618 140H146Z" />
        <path fill="#c9974c" d="M146 140H618L596 180H166Z" />
        {/* Pintu rampa haluan */}
        <path fill="none" stroke="#dfe7ef" strokeWidth="7" strokeLinecap="round" d="M637 86L660 44" />
      </g>

      {/* Air di dalam dock, di depan lambung supaya bagian bawah kapal tetap terlihat */}
      <g clipPath="url(#basin)">
        <g className="dock-water">
          <rect x="40" y="140" width="660" height="130" fill="#2f78b7" fillOpacity="0.4" />
          <rect x="40" y="140" width="660" height="2" fill="#9cc7ea" />
        </g>
      </g>

      {/* Pintu dock dan laut di luarnya */}
      <rect x="716" y="110" width="84" height="30" fill="#0b1f33" />
      <rect x="716" y="140" width="84" height="120" fill="#20588c" />
      <rect x="716" y="140" width="84" height="2" fill="#9cc7ea" />
      <rect x="700" y="100" width="16" height="160" fill="#c9974c" />
    </svg>
  );
}
