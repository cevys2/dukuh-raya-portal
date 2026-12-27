// Tangan kartun yang mengacungkan jempol: lengan terayun masuk dari kiri bawah, pergelangannya
// menyusul, jari mengepal satu per satu sambil jempolnya terangkat. Semua bagian tangan sewarna,
// jadi sambungannya tidak kelihatan dan tetap terbaca sebagai satu bentuk.
// Animasinya di index.css, bagian "Tangan". Murni hiasan.
const FINGERS = [
  "M200 104H284C303 104 314 114 314 130C314 141 311 149 307 156L200 160Z",
  "M200 150L306 151C311 157 314 164 314 172C314 183 309 191 303 200L200 204Z",
  "M200 194L302 195C305 200 306 205 306 211C306 221 302 229 295 236L200 242Z",
  "M190 228H290C296 228 297 232 295 237C292 245 291 249 289 255C284 271 269 280 247 285C231 288 210 288 190 283Z",
];

export default function ThumbsUpHand() {
  return (
    <svg className="hand" viewBox="0 0 315 290" aria-hidden="true">
      <g className="hand-arm">
        <path fill="#2f78b7" d="M60 126L-1500 -30V418L60 262Z" />
        <g className="hand-wrist" fill="#fbd053">
          <path className="hand-thumb" d="M106 125C126 119 140 92 164 71C184 52 179 32 188 13C196 -4 218 -3 231 15C248 40 236 72 221 106L212 127L226 180C196 196 150 196 128 176C114 164 106 142 106 125Z" />
          <path d="M60 125H104C119 124 127 104 151 104H262V262C262 278 246 287 224 287C186 287 150 268 96 266H60Z" />
          {FINGERS.map((d, i) => (
            <path key={d} className="hand-finger" style={{ animationDelay: `${520 + i * 20}ms` }} d={d} />
          ))}
        </g>
        <rect y="106" width="108" height="175" rx="28" fill="#4396d3" />
        <circle cx="73" cy="241" r="16" fill="#fff" />
      </g>
    </svg>
  );
}
