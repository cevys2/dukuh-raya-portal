import { useEffect, useRef } from "react";

// Penampang graving dock: air laut masuk, lalu kapal terangkat dari ganjalnya. Begitu login
// berhasil (`depart`), pintu dock turun dan kapalnya berlayar keluar.
// Animasinya di index.css, bagian "Dock". Murni hiasan, jadi disembunyikan dari pembaca layar.
export default function DockScene({ depart }: { depart: boolean }) {
  const ref = useRef<SVGSVGElement>(null);

  // Login bisa lebih cepat daripada pengisian dock yang 5 detik. Sisanya dikebut, supaya
  // kapal tidak berlayar di atas dock yang masih kering.
  useEffect(() => {
    if (!depart) return;
    ref.current?.querySelectorAll(".dock-water, .dock-ship").forEach((el) => {
      el.getAnimations().forEach((a) => {
        const sisa = 5000 - Number(a.currentTime ?? 5000);
        if (sisa > 300) a.updatePlaybackRate(sisa / 300);
      });
    });
  }, [depart]);

  return (
    <svg ref={ref} className={`dock${depart ? " dock-depart" : ""}`} viewBox="0 0 800 300" aria-hidden="true" focusable="false">
      <defs>
        <clipPath id="basin">
          <path d="M40 110H700V260H100V210H70V160H40Z" />
        </clipPath>
        <clipPath id="gate">
          <path d="M690 0H726V260H690Z" />
        </clipPath>
      </defs>

      {/* Tanah, lalu kolam dock yang digali di dalamnya (dindingnya berundak) */}
      <path fill="#0e3660" d="M0 110H800V300H0Z" />
      <path fill="#0b1f33" d="M40 110H700V260H100V210H70V160H40Z" />
      <path fill="#0b1f33" d="M700 110H800V260H700Z" />

      {/* Ganjal lunas */}
      <g fill="#8fa3b8">
        {[170, 235, 300, 365, 430, 495, 560].map((x) => (
          <rect key={x} x={x} y="246" width="22" height="14" />
        ))}
      </g>

      {/* Kapal ferry (KMP), digambar pada posisi terapung */}
      <g className="dock-sail">
        {/* Riak di belakang buritan, baru kelihatan waktu kapal berlayar */}
        <g className="dock-wake" stroke="#9cc7ea" strokeWidth="3" strokeLinecap="round">
          <path d="M20 146H150M60 156H160M96 166H164" />
        </g>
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
      </g>

      {/* Air di dalam dock, di depan lambung supaya bagian bawah kapal tetap terlihat */}
      <g clipPath="url(#basin)">
        <g className="dock-water">
          <rect x="40" y="140" width="660" height="130" fill="#2f78b7" fillOpacity="0.4" />
          <rect x="40" y="140" width="660" height="2" fill="#9cc7ea" />
        </g>
      </g>

      {/* Laut di luar dock, juga di depan lambung, lalu pintu dock-nya */}
      <rect x="700" y="140" width="100" height="120" fill="#2f78b7" fillOpacity="0.4" />
      <rect x="700" y="140" width="100" height="2" fill="#9cc7ea" />
      <g clipPath="url(#gate)">
        <rect className="dock-gate" x="700" y="100" width="16" height="160" fill="#c9974c" />
      </g>
    </svg>
  );
}
