// Tangan kartun yang mengacungkan jempol: lengan terayun masuk dari kiri bawah, jari mengepal
// satu per satu, lalu jempolnya terangkat. Semua bagiannya sewarna, jadi sambungannya tidak
// kelihatan dan tetap terbaca sebagai satu bentuk. Animasinya di index.css, bagian "Tangan".
const FINGERS = [
  { x: 200, y: 103, w: 114, h: 54 },
  { x: 200, y: 150, w: 114, h: 52 },
  { x: 200, y: 194, w: 106, h: 50 },
  { x: 190, y: 236, w: 104, h: 50 },
];

export default function ThumbsUpHand() {
  return (
    <svg className="hand" viewBox="0 0 315 290" aria-hidden="true">
      <g className="hand-arm">
        <rect x="-1500" y="122" width="1560" height="142" fill="#2f78b7" />
        <g fill="#fbd053">
          <path className="hand-thumb" d="M96 126C128 122 146 92 166 72C184 54 180 32 188 14C196 -4 222 -2 234 16C248 40 234 74 222 106L228 180L110 200Z" />
          <path d="M96 122H116C150 112 190 103 226 103H262V262C262 280 246 288 222 288C182 288 146 270 96 266Z" />
          {FINGERS.map(({ x, y, w, h }, i) => (
            <rect
              key={y}
              className="hand-finger"
              style={{ animationDelay: `${520 + i * 35}ms` }}
              x={x}
              y={y}
              width={w}
              height={h}
              rx={h / 2}
            />
          ))}
        </g>
        <rect y="106" width="108" height="175" rx="28" fill="#4396d3" />
        <circle cx="73" cy="241" r="16" fill="#fff" />
      </g>
    </svg>
  );
}
