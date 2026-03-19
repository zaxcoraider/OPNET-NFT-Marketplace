'use client'

import React, { useState, useRef, useEffect } from 'react'
import { Search, X, TrendingUp } from 'lucide-react'
import { debounce } from '@/utils/helpers'

interface SearchResult {
  id: string
  type: 'nft' | 'collection'
  name: string
  collection?: string
  gradient: string
}

interface SearchBarProps {
  placeholder?: string
  onSearch?: (query: string) => void
  className?: string
  showSuggestions?: boolean
}

const TRENDING_SEARCHES = [
  'Bitcoin Punks',
  'OPNet Genesis',
  'Satoshi Apes',
  'Ordinal Dragons',
]

const MOCK_RESULTS: SearchResult[] = [
  { id: '1', type: 'collection', name: 'Bitcoin Punks', gradient: 'nft-gradient-1' },
  { id: '2', type: 'collection', name: 'Satoshi Apes', gradient: 'nft-gradient-2' },
  { id: '3', type: 'nft', name: 'Bitcoin Punk #1337', collection: 'Bitcoin Punks', gradient: 'nft-gradient-3' },
  { id: '4', type: 'nft', name: 'OPNet Genesis #001', collection: 'OPNet Genesis', gradient: 'nft-gradient-4' },
]

export default function SearchBar({
  placeholder = 'Search NFTs, collections...',
  onSearch,
  className = '',
  showSuggestions = true,
}: SearchBarProps) {
  const [query, setQuery] = useState('')
  const [focused, setFocused] = useState(false)
  const [results, setResults] = useState<SearchResult[]>([])
  const [loading, setLoading] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  const debouncedSearch = useRef(
    debounce((q: unknown) => {
      const searchQuery = q as string
      if (!searchQuery.trim()) {
        setResults([])
        setLoading(false)
        return
      }
      setLoading(false)
      const filtered = MOCK_RESULTS.filter((r) =>
        r.name.toLowerCase().includes(searchQuery.toLowerCase())
      )
      setResults(filtered)
    }, 300)
  ).current

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setFocused(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value
    setQuery(val)
    if (val.trim()) {
      setLoading(true)
      debouncedSearch(val)
    } else {
      setResults([])
      setLoading(false)
    }
    onSearch?.(val)
  }

  const handleClear = () => {
    setQuery('')
    setResults([])
    inputRef.current?.focus()
    onSearch?.('')
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      setFocused(false)
      inputRef.current?.blur()
    }
  }

  const showDropdown = focused && showSuggestions && (query.trim() || true)

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      {/* Input */}
      <div
        className="flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all duration-200"
        style={{
          background: focused ? 'rgba(0,255,136,0.06)' : 'rgba(0,255,136,0.03)',
          border: `1px solid ${focused ? 'rgba(0,255,136,0.4)' : 'rgba(0,255,136,0.10)'}`,
          boxShadow: focused ? '0 0 16px rgba(0,255,136,0.10), 0 0 0 3px rgba(0,255,136,0.06)' : 'none',
        }}
      >
        <Search
          className="w-4 h-4 shrink-0 transition-colors"
          style={{ color: focused ? '#00ff88' : 'rgba(156,163,175,0.5)' }}
        />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={handleChange}
          onFocus={() => setFocused(true)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className="flex-1 bg-transparent text-sm outline-none min-w-0"
          style={{
            color: '#e2e8f0',
            fontFamily: 'Space Grotesk, sans-serif',
          }}
        />
        {query && (
          <button onClick={handleClear} style={{ color: 'rgba(156,163,175,0.5)' }}
            onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.color = '#00ff88' }}
            onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.color = 'rgba(156,163,175,0.5)' }}
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
        {!focused && !query && (
          <kbd
            className="hidden sm:flex items-center px-1.5 py-0.5 text-[10px] rounded"
            style={{
              color: 'rgba(0,255,136,0.4)',
              background: 'rgba(0,255,136,0.05)',
              border: '1px solid rgba(0,255,136,0.12)',
              fontFamily: 'Space Grotesk, monospace',
            }}
          >
            ⌘K
          </kbd>
        )}
      </div>

      {/* Dropdown */}
      {showDropdown && (
        <div
          className="absolute top-full left-0 right-0 mt-2 rounded-xl overflow-hidden shadow-2xl z-50 animate-fade-in"
          style={{
            background: 'rgba(3,8,16,0.97)',
            backdropFilter: 'blur(28px)',
            border: '1px solid rgba(0,255,136,0.12)',
            boxShadow: '0 20px 60px rgba(0,0,0,0.8), 0 0 20px rgba(0,255,136,0.06)',
          }}
        >
          {loading ? (
            <div className="p-4 text-center text-sm" style={{ color: 'rgba(0,255,136,0.5)' }}>Scanning...</div>
          ) : query.trim() && results.length > 0 ? (
            <div>
              <div className="px-4 py-2" style={{ borderBottom: '1px solid rgba(0,255,136,0.07)' }}>
                <span className="text-[10px] tracking-widest uppercase" style={{ color: 'rgba(0,255,136,0.5)', fontFamily: 'Space Grotesk, monospace' }}>Results</span>
              </div>
              {results.map((result) => (
                <button
                  key={result.id}
                  className="w-full flex items-center gap-3 px-4 py-3 transition-colors text-left"
                  style={{ color: '#e2e8f0' }}
                  onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.background = 'rgba(0,255,136,0.05)' }}
                  onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = 'transparent' }}
                  onClick={() => { setQuery(result.name); setFocused(false); onSearch?.(result.name) }}
                >
                  <div className={`w-8 h-8 rounded-lg ${result.gradient} shrink-0`} />
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>{result.name}</p>
                    {result.collection && <p className="text-xs truncate" style={{ color: 'rgba(156,163,175,0.5)' }}>{result.collection}</p>}
                  </div>
                  <span className="ml-auto text-[10px] px-2 py-0.5 rounded tracking-wider shrink-0"
                    style={{
                      background: result.type === 'collection' ? 'rgba(0,255,136,0.10)' : 'rgba(0,212,255,0.10)',
                      color: result.type === 'collection' ? '#00ff88' : '#00d4ff',
                      border: `1px solid ${result.type === 'collection' ? 'rgba(0,255,136,0.25)' : 'rgba(0,212,255,0.25)'}`,
                      fontFamily: 'Space Grotesk, monospace',
                    }}
                  >
                    {result.type === 'collection' ? 'COLLECTION' : 'NFT'}
                  </span>
                </button>
              ))}
            </div>
          ) : query.trim() ? (
            <div className="p-4 text-center text-sm" style={{ color: 'rgba(156,163,175,0.4)' }}>No results found</div>
          ) : (
            <div>
              <div className="px-4 py-2 flex items-center gap-2" style={{ borderBottom: '1px solid rgba(0,255,136,0.07)' }}>
                <TrendingUp className="w-3.5 h-3.5" style={{ color: '#f7931a' }} />
                <span className="text-[10px] tracking-widest uppercase" style={{ color: 'rgba(247,147,26,0.7)', fontFamily: 'Space Grotesk, monospace' }}>Trending</span>
              </div>
              {TRENDING_SEARCHES.map((term) => (
                <button
                  key={term}
                  className="w-full flex items-center gap-3 px-4 py-3 transition-colors text-left"
                  onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.background = 'rgba(0,255,136,0.04)' }}
                  onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = 'transparent' }}
                  onClick={() => { setQuery(term); onSearch?.(term); debouncedSearch(term) }}
                >
                  <Search className="w-3.5 h-3.5 shrink-0" style={{ color: 'rgba(0,255,136,0.4)' }} />
                  <span className="text-sm" style={{ color: 'rgba(226,232,240,0.7)', fontFamily: 'Space Grotesk, sans-serif' }}>{term}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
