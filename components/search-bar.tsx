"use client"

import { useState, useEffect, useRef } from "react"
import { Search, X } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { moduleService } from "@/services/module.service"
import { useRouter, useParams } from "next/navigation"
import { useTranslation } from 'react-i18next'

interface SearchResult {
  id: string
  title: string
  type: "module" | "chapter" | "discussion" | "user"
  description?: string
  url: string
  module?: string
}

export function SearchBar() {
  const [query, setQuery] = useState("")
  const [results, setResults] = useState<SearchResult[]>([])
  const [isOpen, setIsOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const searchRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const router = useRouter()
  const params = useParams()
  const locale = params.locale as string
  const abortController = useRef<AbortController | null>(null)
  const { t } = useTranslation()

  // Debounced search
  useEffect(() => {
    if (!query.trim()) {
      setResults([])
      setIsOpen(false)
      setLoading(false)
      if (abortController.current) abortController.current.abort()
      return
    }
    setLoading(true)
    setIsOpen(true)
    if (abortController.current) abortController.current.abort()
    abortController.current = new AbortController()
    const timeoutId = setTimeout(async () => {
      try {
        const params = { text: query, page: 1, limit: 10 }
        const response = await moduleService.getAllModules(params, abortController.current?.signal)
        if (response.success && response.data) {
          const modules = response.data.data || []
          setResults(
            modules.map((m: any) => ({
              id: m._id,
              title: m.title,
              type: "module",
              description: m.description,
              url: `/modules/${m._id}`,
              module: m.subject,
            }))
          )
          setIsOpen(true)
        } else {
          setResults([])
        }
      } catch (error: any) {
        if (error && error.name !== "AbortError") {
          console.error("Search failed:", error)
          setResults([])
        }
      } finally {
        setLoading(false)
      }
    }, 300)
    return () => {
      clearTimeout(timeoutId)
      if (abortController.current) abortController.current.abort()
    }
  }, [query])

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }

    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  const handleResultClick = (result: SearchResult) => {
    setQuery("")
    setIsOpen(false)
    router.push(`/${locale}${result.url}`)
  }

  const clearSearch = () => {
    setQuery("")
    setResults([])
    setIsOpen(false)
    inputRef.current?.focus()
  }

  const getTypeColor = (type: string) => {
    switch (type) {
      case "module":
        return "bg-blue-100 text-blue-800"
      case "chapter":
        return "bg-green-100 text-green-800"
      case "discussion":
        return "bg-purple-100 text-purple-800"
      case "user":
        return "bg-orange-100 text-orange-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  return (
    <div ref={searchRef} className="relative w-full max-w-sm">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
        <Input
          ref={inputRef}
          type="text"
          placeholder={t('navigation.search_modules_chapters')}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="pl-10 pr-10"
        />
        {query && (
          <Button
            variant="ghost"
            size="sm"
            onClick={clearSearch}
            className="absolute right-1 top-1/2 transform -translate-y-1/2 h-6 w-6 p-0"
          >
            <X className="h-3 w-3" />
          </Button>
        )}
      </div>

      {isOpen && (
        <Card className="absolute top-full left-0 right-0 mt-1 z-50 max-h-96 overflow-y-auto">
          <CardContent className="p-0">
            {loading ? (
              <div className="p-4 text-center text-sm text-muted-foreground">
                {t('navigation.searching')}{query ? ` ${t('navigation.search_modules_chapters')} "${query}"` : ""}...
              </div>
            ) : results.length > 0 ? (
              <div className="py-2">
                {results.map((result) => (
                  <button
                    key={result.id}
                    onClick={() => handleResultClick(result)}
                    className="w-full px-4 py-3 text-left hover:bg-muted/50 focus:bg-muted/50 focus:outline-none"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-medium text-sm truncate">{result.title}</span>
                          <Badge variant="secondary" className={`text-xs ${getTypeColor(result.type)}`}>
                            {t(`navigation.${result.type}`)}
                          </Badge>
                        </div>
                        {result.description && (
                          <p className="text-xs text-muted-foreground line-clamp-2">{result.description}</p>
                        )}
                        {result.module && <p className="text-xs text-muted-foreground mt-1">in {result.module}</p>}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <div className="p-4 text-center text-sm text-muted-foreground">{t('navigation.no_results_found')} "{query}"</div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
