'use client'
import { useState } from 'react'
import Link from 'next/link'

// 순서는 연구소 요청(2026-12-08)대로. 시작 페이지(/)는 기후변화 피해비용
const LINKS = [
  ['/model', '모형 설명'],
  ['/', '기후변화 피해비용'],
  ['/scc', '탄소의 사회적 비용 (SCC)'],
  ['/regional', '한국 지역별 기후변화 피해 추정'],
  ['/scenario', '한국 확률론적 미래 전망 시나리오'],
] as const

/** 상단 공용 내비게이션 — 모바일에서는 햄버거 버튼으로 접힘 */
export default function TopNav({ active }: { active: string }) {
  const [open, setOpen] = useState(false)
  return (
    <nav className="top-nav">
      <span className="brand">한국형 앙상블 기후변화통합평가모형</span>
      <button
        type="button"
        className="nav-toggle"
        aria-label="메뉴 열기"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        <svg width="18" height="14" viewBox="0 0 18 14" aria-hidden="true">
          <path d="M1 1h16M1 7h16M1 13h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </button>
      <div className={`nav-links${open ? ' open' : ''}`}>
        {LINKS.map(([href, label]) => (
          // next/link를 써야 basePath(/climateeconlab-web-dashboard)가 자동으로 붙는다
          <Link key={href} href={href} className={active === href ? 'active' : undefined} onClick={() => setOpen(false)}>
            {label}
          </Link>
        ))}
      </div>
    </nav>
  )
}
