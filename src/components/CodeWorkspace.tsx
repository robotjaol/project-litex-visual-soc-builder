import React, { useMemo, useState } from 'react';
import JSZip from 'jszip';
import { Copy, Check, Download, FolderArchive, FileCode2 } from 'lucide-react';
import { useSoc } from '@/src/store/socStore';
import { downloadTextFile, sanitizeIdentifier } from '@/src/lib/utils';
import { Button } from './ui/button';
import { cn } from '@/src/lib/utils';

function highlightLine(line: string, lang: string): React.ReactNode {
  const trimmed = line.trimStart();
  if (
    (lang === 'python' && trimmed.startsWith('#')) ||
    ((lang === 'verilog' || lang === 'c' || lang === 'cst') &&
      (trimmed.startsWith('//') || trimmed.startsWith('/*') || trimmed.startsWith('*')))
  ) {
    return <span className="text-slate-400 dark:text-slate-500 italic">{line}</span>;
  }

  if (lang === 'python') {
    const parts = line.split(/(\b(?:from|import|class|def|return|if|else|self|True|False|None|in|for)\b)/g);
    return parts.map((part, idx) =>
      /^(from|import|class|def|return|if|else|self|True|False|None|in|for)$/.test(part) ? (
        <span key={idx} className="text-blue-700 dark:text-blue-400 font-medium">
          {part}
        </span>
      ) : (
        <span key={idx}>{part}</span>
      )
    );
  }

  if (lang === 'verilog') {
    const parts = line.split(/(\b(?:module|endmodule|input|output|inout|wire|assign|reg)\b)/g);
    return parts.map((part, idx) =>
      /^(module|endmodule|input|output|inout|wire|assign|reg)$/.test(part) ? (
        <span key={idx} className="text-indigo-700 dark:text-indigo-400 font-medium">
          {part}
        </span>
      ) : (
        <span key={idx}>{part}</span>
      )
    );
  }

  if (lang === 'c') {
    if (trimmed.startsWith('#define') || trimmed.startsWith('#ifndef') || trimmed.startsWith('#endif')) {
      return <span className="text-teal-700 dark:text-teal-400">{line}</span>;
    }
  }

  if (lang === 'cst') {
    if (trimmed.startsWith('IO_LOC') || trimmed.startsWith('IO_PORT')) {
      const [kw, ...rest] = line.split(' ');
      return (
        <>
          <span className="text-amber-700 dark:text-amber-400 font-medium">{kw}</span>
          <span> {rest.join(' ')}</span>
        </>
      );
    }
  }

  return line;
}

export function CodeWorkspace() {
  const { state, generatedFiles, dispatch } = useSoc();
  const [activePath, setActivePath] = useState<string>(generatedFiles[0]?.path ?? 'soc.py');
  const [copied, setCopied] = useState(false);

  const activeFile = useMemo(
    () => generatedFiles.find((f) => f.path === activePath) ?? generatedFiles[0],
    [generatedFiles, activePath]
  );

  const lines = useMemo(() => activeFile.content.split('\n'), [activeFile]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeFile.content);
      setCopied(true);
      dispatch({ type: 'SET_TOAST', message: `Copied ${activeFile.path}` });
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      dispatch({ type: 'SET_TOAST', message: 'Clipboard unavailable in browser context' });
    }
  };

  const handleDownloadZip = async () => {
    const zip = new JSZip();
    const folderName = sanitizeIdentifier(state.project.name) || 'litex_tangnano9k_soc';
    const root = zip.folder(folderName);
    if (!root) return;
    generatedFiles.forEach((f) => {
      root.file(f.path, f.content);
    });
    const blob = await zip.generateAsync({ type: 'blob' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${folderName}.zip`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    dispatch({ type: 'SET_TOAST', message: `Downloaded ${folderName}.zip` });
  };

  return (
    <div className="flex flex-1 min-h-0 overflow-hidden bg-background">
      {/* File navigation tree */}
      <aside className="w-60 shrink-0 border-r border-border bg-card flex flex-col">
        <div className="border-b border-border px-3 py-3 space-y-1">
          <h1 className="text-xs font-semibold text-foreground">Generated Source Package</h1>
          <p className="text-[11px] text-muted-foreground">
            Live output synced to your visual model.
          </p>
        </div>

        <div className="flex-1 overflow-y-auto p-2 space-y-0.5">
          {generatedFiles.map((file) => {
            const active = file.path === activeFile.path;
            return (
              <button
                key={file.path}
                type="button"
                onClick={() => setActivePath(file.path)}
                className={cn(
                  'flex w-full items-start gap-2 rounded-md px-2.5 py-2 text-left transition-colors cursor-pointer',
                  active
                    ? 'bg-accent text-accent-foreground'
                    : 'text-foreground hover:bg-muted'
                )}
              >
                <FileCode2 className="mt-0.5 h-3.5 w-3.5 shrink-0 opacity-80" />
                <div className="min-w-0">
                  <div className="font-mono text-xs font-medium truncate">{file.path}</div>
                  <div className="text-[10px] text-muted-foreground truncate">{file.description}</div>
                </div>
              </button>
            );
          })}
        </div>

        <div className="border-t border-border p-3">
          <Button size="sm" onClick={handleDownloadZip} className="w-full">
            <FolderArchive className="h-3.5 w-3.5" />
            Download ZIP Package
          </Button>
        </div>
      </aside>

      {/* Code Viewer */}
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-surface px-4 py-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-mono text-xs font-semibold text-foreground truncate">
              {activeFile.path}
            </span>
            <span className="text-[11px] text-muted-foreground hidden sm:inline">
              · {lines.length} lines · {activeFile.language}
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <Button variant="outline" size="xs" onClick={handleCopy}>
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'Copied' : 'Copy'}
            </Button>
            <Button
              variant="outline"
              size="xs"
              onClick={() => downloadTextFile(activeFile.path, activeFile.content)}
            >
              <Download className="h-3.5 w-3.5" />
              Download File
            </Button>
          </div>
        </div>

        <div className="flex-1 overflow-auto bg-card">
          <pre className="p-4 font-mono text-xs leading-5 text-foreground">
            <code>
              {lines.map((line, i) => (
                <div key={i} className="flex hover:bg-surface/80">
                  <span className="w-10 shrink-0 select-none pr-4 text-right text-muted-foreground/60 tabular-nums">
                    {i + 1}
                  </span>
                  <span className="whitespace-pre flex-1">{highlightLine(line, activeFile.language)}</span>
                </div>
              ))}
            </code>
          </pre>
        </div>
      </div>
    </div>
  );
}
