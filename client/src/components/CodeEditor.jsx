import Editor from '@monaco-editor/react';

/**
 * Monaco wrapper (LLD 3.7): 60vh height, vs-dark theme, no minimap.
 * Monaco itself is loaded from the jsDelivr CDN by @monaco-editor/react.
 */
export default function CodeEditor({ value, onChange, language = 'javascript', readOnly = false, height = '60vh' }) {
  return (
    <div className="overflow-hidden rounded-lg border border-slate-700">
      <Editor
        height={height}
        language={language}
        value={value}
        theme="vs-dark"
        onChange={(v) => onChange(v ?? '')}
        options={{
          minimap: { enabled: false },
          fontSize: 14,
          readOnly,
          automaticLayout: true,
          scrollBeyondLastLine: false,
          wordWrap: 'on',
          tabSize: 2,
        }}
        loading={
          <div className="flex h-full items-center justify-center bg-slate-900 text-sm text-slate-400">
            Loading editor...
          </div>
        }
      />
    </div>
  );
}
