import { ChevronRight, Home } from "lucide-react"
import Link from "next/link"

interface BreadcrumbItem {
  label: string
  href?: string
  icon?: React.ReactNode
}

interface BreadcrumbProps {
  items: BreadcrumbItem[]
  className?: string
}

export function Breadcrumb({ items, className = "" }: BreadcrumbProps) {
  return (
    <nav className={`flex items-center text-sm text-gray-500 ${className}`}>
      {items.map((item, index) => (
        <div key={index} className="flex items-center">
          {index > 0 && <ChevronRight className="w-4 h-4 mx-2 flex-shrink-0" />}
          {item.href && index < items.length - 1 ? (
            <Link
              href={item.href}
              className="flex items-center hover:text-gray-700 transition-colors max-w-[120px] sm:max-w-[150px] md:max-w-[300px]"
            >
              {item.icon && <span className=" flex-shrink-0">{item.icon}</span>}
              <span className="truncate">{item.label}</span>
            </Link>
          ) : (
            <span className="flex items-center text-gray-900 font-medium max-w-[120px] sm:max-w-[150px] md:max-w-[400px]">
              {item.icon && <span className="mr-1 flex-shrink-0">{item.icon}</span>}
              <span className="truncate">{item.label}</span>
            </span>
          )}
        </div>
      ))}
    </nav>
  )
}
