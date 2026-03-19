'use client'

import React, { useEffect, useRef, useCallback } from 'react'

/* Floating neon particles (pure CSS via inline styles) */
const PARTICLES = [
  { size: 3,  left: '8%',  dur: 18, delay: 0,   color: '#00ff88' },
  { size: 2,  left: '22%', dur: 24, delay: 4,   color: '#00d4ff' },
  { size: 4,  left: '38%', dur: 20, delay: 8,   color: '#f7931a' },
  { size: 2,  left: '55%', dur: 22, delay: 2,   color: '#00ff88' },
  { size: 3,  left: '70%', dur: 26, delay: 6,   color: '#ffd700' },
  { size: 2,  left: '85%', dur: 19, delay: 10,  color: '#00d4ff' },
  { size: 5,  left: '15%', dur: 28, delay: 14,  color: '#bf7fff' },
  { size: 2,  left: '92%', dur: 21, delay: 3,   color: '#00ff88' },
]

export default function CyberpunkBackground() {
  const followerRef = useRef<HTMLDivElement>(null)

  // Detect touch/mobile — skip cursor effects entirely
  const isTouch = typeof window !== 'undefined' && window.matchMedia('(hover: none) and (pointer: coarse)').matches

  const handleMouseMove = useCallback((e: MouseEvent) => {
    const el = followerRef.current
    if (!el) return
    el.style.left = `${e.clientX}px`
    el.style.top  = `${e.clientY}px`
  }, [])

  const handleClick = useCallback((e: MouseEvent) => {
    const ripple = document.createElement('div')
    ripple.className = 'ripple'
    ripple.style.cssText = `
      width:20px;height:20px;
      left:${e.clientX - 10}px;
      top:${e.clientY - 10}px;
      position:fixed;z-index:9997;
    `
    document.body.appendChild(ripple)
    setTimeout(() => ripple.remove(), 500)
  }, [])

  useEffect(() => {
    if (isTouch) return
    window.addEventListener('mousemove', handleMouseMove, { passive: true })
    window.addEventListener('click', handleClick)
    return () => {
      window.removeEventListener('mousemove', handleMouseMove)
      window.removeEventListener('click', handleClick)
    }
  }, [handleMouseMove, handleClick, isTouch])

  return (
    <>
      {/* Cursor follower glow — desktop/mouse only */}
      {!isTouch && <div ref={followerRef} className="cursor-follower" />}

      {/* Fixed decorative background layer */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">

        {/* Large ambient glow blobs */}
        <div
          className="absolute rounded-full opacity-20 animate-pulse-slow"
          style={{
            width: 600, height: 600,
            top: '-10%', left: '15%',
            background: 'radial-gradient(circle, rgba(0,255,136,0.15) 0%, transparent 70%)',
            filter: 'blur(80px)',
          }}
        />
        <div
          className="absolute rounded-full opacity-15 animate-pulse-slow"
          style={{
            width: 500, height: 500,
            bottom: '5%', right: '10%',
            background: 'radial-gradient(circle, rgba(247,147,26,0.20) 0%, transparent 70%)',
            filter: 'blur(80px)',
            animationDelay: '2s',
          }}
        />
        <div
          className="absolute rounded-full opacity-10 animate-pulse-slow"
          style={{
            width: 400, height: 400,
            top: '40%', right: '25%',
            background: 'radial-gradient(circle, rgba(0,212,255,0.15) 0%, transparent 70%)',
            filter: 'blur(60px)',
            animationDelay: '4s',
          }}
        />

        {/* Floating particles */}
        {PARTICLES.map((p, i) => (
          <div
            key={i}
            className="particle"
            style={{
              width:  p.size,
              height: p.size,
              left:   p.left,
              bottom: '-10px',
              background: `radial-gradient(circle, ${p.color} 0%, transparent 70%)`,
              boxShadow: `0 0 ${p.size * 3}px ${p.color}`,
              animationDuration: `${p.dur}s`,
              animationDelay:    `${p.delay}s`,
            }}
          />
        ))}

        {/* Horizontal neon lines */}
        <div
          className="absolute left-0 right-0"
          style={{
            top: '33%',
            height: 1,
            background: 'linear-gradient(90deg, transparent 0%, rgba(0,255,136,0.08) 40%, rgba(0,255,136,0.15) 50%, rgba(0,255,136,0.08) 60%, transparent 100%)',
          }}
        />
        <div
          className="absolute left-0 right-0"
          style={{
            top: '66%',
            height: 1,
            background: 'linear-gradient(90deg, transparent 0%, rgba(0,212,255,0.06) 30%, rgba(0,212,255,0.12) 50%, rgba(0,212,255,0.06) 70%, transparent 100%)',
          }}
        />

        {/* Corner accent — top left */}
        <svg
          className="absolute top-0 left-0 opacity-20"
          width={120} height={120}
          viewBox="0 0 120 120"
        >
          <path d="M0 60 L0 0 L60 0" fill="none" stroke="#00ff88" strokeWidth="1" />
          <path d="M0 30 L0 0 L30 0" fill="none" stroke="#00ff88" strokeWidth="2" />
          <circle cx="0" cy="0" r="4" fill="#00ff88" />
        </svg>

        {/* Corner accent — bottom right */}
        <svg
          className="absolute bottom-0 right-0 opacity-20"
          width={120} height={120}
          viewBox="0 0 120 120"
        >
          <path d="M120 60 L120 120 L60 120" fill="none" stroke="#f7931a" strokeWidth="1" />
          <path d="M120 90 L120 120 L90 120" fill="none" stroke="#f7931a" strokeWidth="2" />
          <circle cx="120" cy="120" r="4" fill="#f7931a" />
        </svg>
      </div>
    </>
  )
}
