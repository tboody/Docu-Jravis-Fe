"use client";

import type { RawTextResult } from "@/types/analysis";

interface Props {
  result: RawTextResult;
  mode: string;
}

export function RawResults({ result, mode }: Props) {
  return (
    <div className="rounded-xl border border-[#1e1e1e] bg-[#0d0d0d] overflow-hidden">
      <div className="flex items-center gap-2 px-4 py-3 border-b border-[#1e1e1e] bg-[#111111]">
        <span className="w-3 h-3 rounded-full bg-[#f44250]/70" />
        <span className="w-3 h-3 rounded-full bg-[#f59e0b]/70" />
        <span className="w-3 h-3 rounded-full bg-[#00d26a]/70" />
        <span className="ml-3 text-xs text-gray-500 font-mono">codeflowai — {mode}</span>
      </div>
      <pre className="p-5 font-mono text-xs text-gray-300 leading-5 whitespace-pre-wrap overflow-x-auto max-h-[600px] overflow-y-auto">
        {result.output}
      </pre>
    </div>
  );
}
