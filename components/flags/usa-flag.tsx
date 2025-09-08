export function USAFlag({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 1235 650"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* USA flag simplified version */}
      <rect width="1235" height="650" fill="#B22234"/>
      <rect width="1235" height="50" y="50" fill="#fff"/>
      <rect width="1235" height="50" y="150" fill="#fff"/>
      <rect width="1235" height="50" y="250" fill="#fff"/>
      <rect width="1235" height="50" y="350" fill="#fff"/>
      <rect width="1235" height="50" y="450" fill="#fff"/>
      <rect width="1235" height="50" y="550" fill="#fff"/>
      <rect width="494" height="350" fill="#3C3B6E"/>
      {/* Stars simplified as white dots */}
      <circle cx="62" cy="44" r="8" fill="#fff"/>
      <circle cx="124" cy="44" r="8" fill="#fff"/>
      <circle cx="186" cy="44" r="8" fill="#fff"/>
      <circle cx="248" cy="44" r="8" fill="#fff"/>
      <circle cx="310" cy="44" r="8" fill="#fff"/>
      <circle cx="372" cy="44" r="8" fill="#fff"/>
      <circle cx="434" cy="44" r="8" fill="#fff"/>
      <circle cx="93" cy="88" r="8" fill="#fff"/>
      <circle cx="155" cy="88" r="8" fill="#fff"/>
      <circle cx="217" cy="88" r="8" fill="#fff"/>
      <circle cx="279" cy="88" r="8" fill="#fff"/>
      <circle cx="341" cy="88" r="8" fill="#fff"/>
      <circle cx="403" cy="88" r="8" fill="#fff"/>
    </svg>
  )
}
