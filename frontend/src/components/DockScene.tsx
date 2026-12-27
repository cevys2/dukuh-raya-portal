import { useEffect, useRef } from "react";

// Satu garis ombak menerus, dipakai kolam dan laut, jadi keduanya bertemu tanpa sambungan.
const WAVE = "M-20 140q20-4 40 0" + "t40 0".repeat(22);

function Water() {
  return (
    <>
      <path fill="#194368" d={`${WAVE}V270H-20Z`} />
      <path fill="#163a5c" d="M0 206H800V270H0Z" />
    </>
  );
}

function Surface() {
  return <path fill="none" stroke="#9cc7ea" strokeWidth="2" d={WAVE} />;
}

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
        {/* basin dan sea bertumpuk di x 704-712, persis di balik pintu dock */}
        <clipPath id="basin"><path d="M40 110H712V260H100V210H70V160H40Z" /></clipPath>
        <clipPath id="sea"><path d="M704 100H800V260H704Z" /></clipPath>
        <clipPath id="gate"><path d="M690 0H726V260H690Z" /></clipPath>
        {/* Di atas garis air sewarna bukit, makin ke dasar makin gelap: tepinya tidak kelihatan
            waktu pintu dock sudah turun */}
        <linearGradient id="pit" gradientUnits="userSpaceOnUse" x1="0" y1="140" x2="0" y2="195">
          <stop stopColor="#0d2f53" />
          <stop offset="1" stopColor="#0b1f33" />
        </linearGradient>
      </defs>

      {/* Latar: bukit dan derek, satu siluet */}
      <g fill="#0d2f53">
        <path d="M-200 110V84C-130 78 -60 104 0 92C60 80 110 96 170 90C240 82 300 66 380 74C470 84 520 96 590 88C660 80 730 62 800 70V141H700V110Z" />
        <g className="dock-crane">
          <path d="M730 141L738 56H728V48H782V56H772L780 141H770L765 72H745L740 141Z" />
          <path d="M736 50V28C736 25 738 23 741 23H770C773 23 775 25 775 28V50Z" />
          <path d="M744 30L695 -26L699 -30L758 22L752 -14L758 -15L770 30Z" />
          <path d="M695 -28H698V8H695Z" />
        </g>
      </g>

      {/* Kolam, lalu air (tidak tembus pandang) di BELAKANG kapal */}
      <path fill="url(#pit)" d="M40 110H700V260H100V210H70V160H40Z" />
      <g clipPath="url(#basin)"><g className="dock-water"><Water /></g></g>
      <g clipPath="url(#sea)"><Water /></g>

      {/* Tanah sampai jauh ke bawah dan ke kiri (gambarnya digeser di layar penuh), dua lapisan,
          lalu dinding beton dock */}
      <path fill="#0e3660" d="M-200 110H40V160H70V210H100V260H800V2200H-200Z" />
      <g fill="#0b1f33" fillOpacity="0.28">
        <path d="M-200 396C-120 412 -60 412 0 402C120 388 240 390 380 402S660 418 800 400V2200H-200Z" />
        <path d="M-200 552C-130 538 -60 540 0 548C140 562 280 556 420 542S680 532 800 548V2200H-200Z" />
      </g>
      <path fill="none" stroke="#14487a" strokeWidth="6" strokeLinejoin="round" d="M-200 113H37V163H67V213H97V263H800" />

      {/* Ganjal lunas */}
      <g fill="#8fa3b8" fillOpacity="0.55">
        {[214, 272, 330, 388, 446, 504, 562].map((x) => (
          <rect key={x} x={x} y="246" width="22" height="14" rx="2" />
        ))}
      </g>

      <g className="dock-sail">
        {/* Riak dan buih di belakang buritan, baru kelihatan waktu kapal berlayar */}
        <g className="dock-wake">
          <path fill="none" stroke="#9cc7ea" strokeWidth="3" strokeLinecap="round" d="M34 150H128M74 159H142" />
          <path fill="#dfe7ef" d="M66 141C71 136 81 135 87 138C93 132 105 131 111 136C118 129 136 130 148 141Z" />
        </g>
        <g className="dock-pitch">
          <g className="dock-ship">
            {/* Kemudi, baling-baling, lambung bawah air */}
            <path fill="#2f78b7" d="M154 138H168L171 173C171 175 170 176 168 176H160C158 176 157 175 157 173Z" />
            <path fill="#dfe7ef" d="M181 163C176 158 176 148 181 146C186 148 186 158 184 162H200V166H184C186 170 186 178 181 180C176 178 176 168 181 163Z" />
            <path fill="#2f78b7" d="M144 134H624C616 158 606 172 588 180H214C200 180 200 156 146 146Z" />
            {/* Cerobong, tiang radar, geladak penumpang, anjungan */}
            <path fill="#c9974c" d="M272 62L278 30C278 28 280 26 282 26H304C307 26 308 28 308 30L304 62Z" />
            <path fill="#fff" d="M276 39H307L306 47H274.5Z" />
            <path fill="none" stroke="#dfe7ef" strokeWidth="3" strokeLinecap="round" d="M478 40V18M467 23H489" />
            <rect x="214" y="60" width="330" height="32" rx="7" fill="#dfe7ef" />
            <path fill="#fff" d="M424 62V46C424 41 427 38 432 38H508C513 38 516 40 518 44L526 62Z" />
            <path fill="#14487a" d="M452 45H507C509 45 510 46 511 47L514 54H452C450 54 449 53 449 51V48C449 46 450 45 452 45Z" />
            {/* Sekoci */}
            <path fill="#c9974c" d="M326 47H362C362 55 357 59 351 59H337C331 59 326 55 326 47ZM374 47H410C410 55 405 59 399 59H385C379 59 374 55 374 47Z" />
            {/* Rampa haluan terangkat, dengan kawat dan tiangnya */}
            <path fill="none" stroke="#8fa3b8" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" d="M588 84V52L652 46" />
            <path fill="none" stroke="#dfe7ef" strokeWidth="10" strokeLinecap="round" d="M636 104L655 46" />
            {/* Lambung, garis air, bukaan geladak kendaraan */}
            <path fill="#fff" d="M132 90C132 86 134 84 138 84H584L596 76H636C640 76 642 79 641 83L624 138H146C139 122 134 106 132 90Z" />
            <path fill="#c9974c" d="M142.5 130H626.5L624 138H146Z" />
            <g fill="#14487a">
              {[232, 270, 308, 346, 384, 422, 460, 498].map((x) => (
                <rect key={x} x={x} y="67" width="24" height="10" rx="4" />
              ))}
              {[172, 248, 324, 400, 476].map((x) => (
                <rect key={x} x={x} y="98" width="56" height="16" rx="8" />
              ))}
              <circle cx="600" cy="106" r="7" />
            </g>
          </g>
        </g>
      </g>

      {/* Garis permukaan air di depan lambung, lalu pintu dock */}
      <g clipPath="url(#basin)"><g className="dock-water"><Surface /></g></g>
      <g clipPath="url(#sea)"><Surface /></g>
      <g clipPath="url(#gate)">
        <rect className="dock-gate" x="700" y="100" width="16" height="164" rx="3" fill="#c9974c" />
      </g>
      <path className="dock-ripple" stroke="#9cc7ea" strokeWidth="3" strokeLinecap="round" d="M676 146H740" />
    </svg>
  );
}
