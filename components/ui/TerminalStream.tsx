"use client";

import { useEffect, useRef } from "react";

interface TerminalStreamProps {
  lines: string[];
  isRunning: boolean;
  className?: string;
}

export function TerminalStream({ lines, isRunning, className }: TerminalStreamProps) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [lines]);

  return (
    <div
      className={`relative flex flex-col rounded-xl border border-[#1e1e1e] bg-[#0d0d0d] overflow-hidden ${className ?? ""}`}
    >
      {/* Terminal chrome */}
      <div className="flex items-center gap-2 px-4 py-3 border-b border-[#1e1e1e] bg-[#111111]">
        <span className="w-3 h-3 rounded-full bg-[#f44250]/70" />
        <span className="w-3 h-3 rounded-full bg-[#f59e0b]/70" />
        <span className="w-3 h-3 rounded-full bg-[#00d26a]/70" />
        <span className="ml-3 text-xs text-gray-500 font-mono">codeflowai — analysis</span>
        {isRunning && (
          <span className="ml-auto flex items-center gap-1.5 text-[#00d26a] text-xs">
            <span className="w-1.5 h-1.5 rounded-full bg-[#00d26a] animate-pulse" />
            running
          </span>
        )}
      </div>

      {/* Output */}
      <div className="flex-1 overflow-y-auto p-4 font-mono text-xs leading-5 text-gray-300 min-h-64 max-h-96">
        {lines.length === 0 && (
          <p className="text-gray-600 italic">Waiting for output…</p>
        )}
        {lines.map((line, i) => (
          <div key={i} className="flex gap-2">
            <span className="text-[#8b5cf6]/40 select-none shrink-0">›</span>
            <span className={line.includes("ERROR") || line.includes("error") ? "text-[#f44250]" : "text-gray-300"}>
              {line}
            </span>
          </div>
        ))}
        {isRunning && (
          <div className="flex gap-2 mt-1">
            <span className="text-[#8b5cf6]/40 select-none">›</span>
            <span className="text-[#00d26a] cursor-blink">▋</span>
          </div>
        )}
        <div ref={bottomRef} />
      </div>
    </div>
  );
}
