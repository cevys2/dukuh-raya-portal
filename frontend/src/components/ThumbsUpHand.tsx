// Tangan juru dock yang mengacungkan jempol: lengan berayun masuk dari kanan, jari mengepal
// satu per satu sambil jempolnya terangkat. Bentuk dan geraknya meniru rekaman tangan asli.
// Animasinya di index.css, bagian "Tangan". Murni hiasan.
const FINGERS = [
  { d: "M182 716L246 722", w: 40, nail: [246, 721, 4] },
  { d: "M152 668L240 692", w: 46, nail: [238, 691, 6] },
  { d: "M142 612L240 654", w: 48, nail: [242, 655, 8] },
  { d: "M150 556C156 582 180 594 230 614", w: 48, nail: [232, 615, 12] },
];

export default function ThumbsUpHand() {
  return (
    <svg className="hand" viewBox="90 290 600 640" aria-hidden="true" fill="none" strokeLinecap="round">
      <g className="hand-arm">
        {/* Telapak dan pergelangan */}
        <path fill="#dba27c" d="M190 506L300 508L392 545C425 600 455 635 505 680L700 860L600 1010L472 893C445 866 425 856 395 846C345 830 310 800 265 768L195 745Z" />
        <path fill="#c4875f" d="M168 536L280 516C292 560 262 600 268 650C272 700 292 740 282 779L265 768C245 760 225 752 212 738L168 600Z" />
        <path stroke="#c4875f" strokeWidth="5" d="M300 700C318 742 350 775 392 792M404 842C428 820 446 790 450 752" />

        {/* Lengan baju kerja */}
        <path fill="#c9974c" d="M578 706L458 908L760 1200L900 960Z" />
        <path fill="#a97a36" d="M578 706L458 908L486 935L608 734Z" />
        <path fill="#eef3f8" d="M636 760L514 962L544 990L668 790Z" />

        <g className="hand-thumb">
          <path fill="#dba27c" d="M290 600C290 520 268 455 260 410C254 368 266 330 288 315C304 304 319 322 321 350C322 364 321 376 319 386C334 405 344 428 352 456C364 492 380 526 402 560L372 660Z" />
          <path fill="#f3cdb6" d="M300 317C312 321 319 350 315 382C300 380 290 366 290 346C290 332 294 321 300 317Z" />
          <path stroke="#c4875f" strokeWidth="4" d="M272 440C286 444 298 438 308 430" />
        </g>

        {/* Ruas telunjuk yang menyambung ke pangkal jempol */}
        <path stroke="#c4875f" strokeWidth="50" strokeLinecap="butt" d="M284 530L176 530C152 530 146 544 150 560" />
        <path stroke="#dba27c" strokeWidth="44" strokeLinecap="butt" d="M284 530L176 530C152 530 146 544 150 560" />
        {FINGERS.map(({ d, w, nail: [x, y, deg] }, i) => (
          <g key={d} className="hand-finger" style={{ animationDelay: `${(FINGERS.length - i) * 35 + 520}ms` }}>
            <path stroke="#c4875f" strokeWidth={w + 6} d={d} />
            <path stroke="#dba27c" strokeWidth={w} d={d} />
            <rect x={x - 16} y={y - 11} width="32" height="22" rx="10" fill="#f3cdb6" transform={`rotate(${deg} ${x} ${y})`} />
          </g>
        ))}
      </g>
    </svg>
  );
}
