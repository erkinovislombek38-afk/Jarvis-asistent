import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { Translation } from '../types';

interface CodeBlockProps {
    language: string | undefined;
    children?: React.ReactNode;
    labels: Translation;
}

const CodeBlock: React.FC<CodeBlockProps> = ({ language, children, labels }) => {
    const [isCopied, setIsCopied] = useState(false);

    const handleCopy = () => {
        if (children) {
            const text = String(children).replace(/\n$/, '');
            navigator.clipboard.writeText(text);
            setIsCopied(true);
            setTimeout(() => setIsCopied(false), 2000);
        }
    };

    return (
        <div className="my-3 rounded-lg overflow-hidden border border-cyan-900/50 bg-[#0d1117] shadow-lg">
            <div className="bg-cyan-950/40 px-3 py-2 text-xs text-cyan-400 border-b border-cyan-900/30 font-orbitron flex justify-between items-center select-none">
                <span className="uppercase tracking-wider">{language || labels.code}</span>
                <button 
                    onClick={handleCopy} 
                    className="flex items-center gap-1.5 hover:text-white transition-colors"
                    title={labels.copy}
                >
                    {isCopied ? <Check size={14} className="text-green-400" /> : <Copy size={14} />}
                    <span className="text-[10px]">{isCopied ? labels.copied : labels.copy}</span>
                </button>
            </div>
            <pre className="p-4 overflow-x-auto custom-scrollbar">
                <code className="!bg-transparent text-cyan-100 font-mono text-sm leading-relaxed">
                    {children}
                </code>
            </pre>
        </div>
    );
};

export default CodeBlock;