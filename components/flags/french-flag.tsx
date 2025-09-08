export function FrenchFlag({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 900 600"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* French flag: Blue, White, Red (left to right) */}
      <rect width="300" height="600" fill="#002395"/>
      <rect x="300" width="300" height="600" fill="#fff"/>
      <rect x="600" width="300" height="600" fill="#ED2939"/>
    </svg>
  )
}
