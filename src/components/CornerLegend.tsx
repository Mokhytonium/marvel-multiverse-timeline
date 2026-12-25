import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

export function CornerLegend() {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <aside className={`corner-legend ${collapsed ? 'is-collapsed' : ''}`} aria-label="Arrow guide">
      <button
        type="button"
        className="corner-legend-toggle"
        onClick={() => setCollapsed((v) => !v)}
        aria-expanded={!collapsed}
      >
        <span className="corner-legend-title">Arrow Guide</span>
        {collapsed ? <ChevronUp size={13} strokeWidth={2} /> : <ChevronDown size={13} strokeWidth={2} />}
      </button>

      {!collapsed && (
        <div className="corner-legend-body">
          <div className="corner-legend-row">
            <svg width="34" height="10" viewBox="0 0 34 10" aria-hidden="true">
              <path d="M2 5h25" stroke="#2563EB" strokeWidth="1.9" strokeLinecap="round" />
              <path d="M26 2l5.5 3L26 8z" fill="#2563EB" />
            </svg>
            <span>Multiverse jump</span>
          </div>

          <div className="corner-legend-row">
            <svg width="34" height="10" viewBox="0 0 34 10" aria-hidden="true">
              <path d="M2 5h25" stroke="#D97706" strokeWidth="1.9" strokeDasharray="4.5 3" strokeLinecap="round" />
              <path d="M26 2l5.5 3L26 8z" fill="#D97706" />
            </svg>
            <span>Time travel</span>
          </div>

          <div className="corner-legend-row">
            <svg width="34" height="10" viewBox="0 0 34 10" aria-hidden="true">
              <path d="M2 5h25" stroke="#2563EB" strokeWidth="2.6" strokeLinecap="round" />
              <path d="M2 5h25" stroke="#D97706" strokeWidth="1.2" strokeDasharray="3.5 3.5" strokeLinecap="round" />
              <path d="M26 2l5.5 3L26 8z" fill="#2563EB" />
            </svg>
            <span>Time + Multiverse</span>
          </div>

          <div className="corner-legend-row">
            <svg width="34" height="10" viewBox="0 0 34 10" aria-hidden="true">
              <path d="M2 5h25" stroke="#7C3AED" strokeWidth="1.8" strokeDasharray="1.8 3" strokeLinecap="round" />
              <path d="M26 2l5.5 3L26 8z" fill="#7C3AED" />
            </svg>
            <span>Post-credits jump</span>
          </div>

          <div className="corner-legend-row">
            <svg width="34" height="10" viewBox="0 0 34 10" aria-hidden="true">
              <path d="M2 5h25" stroke="#059669" strokeWidth="1.9" strokeDasharray="3 3" strokeLinecap="round" />
              <path d="M26 2l5.5 3L26 8z" fill="#059669" />
            </svg>
            <span>Prerequisite (must-watch)</span>
          </div>

          <div className="corner-legend-row corner-legend-divider">
            <svg width="34" height="10" viewBox="0 0 34 10" aria-hidden="true">
              <path d="M4 5h14" stroke="#71717A" strokeWidth="1.2" />
              <circle cx="22" cy="5" r="3" fill="#FFFFFF" stroke="#2563EB" strokeWidth="1.4" />
            </svg>
            <span>Target rail (no film in year)</span>
          </div>
        </div>
      )}
    </aside>
  );
}
