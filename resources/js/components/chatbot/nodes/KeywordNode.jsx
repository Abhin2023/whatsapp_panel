import { Handle, Position } from '@xyflow/react';

export default function KeywordNode({ data, selected }) {
    const keywords = data.keywords || [];
    const matchType = data.matchType || 'exact';
    return (
        <div className={`bg-green-50 border-2 ${selected ? 'border-green-500 shadow-lg' : 'border-green-300'} rounded-xl p-4 min-w-[220px] shadow-sm`}>
            <Handle type="target" position={Position.Top} className="!w-3 !h-3 !bg-green-500" />
            <div className="flex items-center gap-2 mb-2">
                <span className="text-lg">🔑</span>
                <span className="font-bold text-green-800 text-sm">START / KEYWORD</span>
                <span className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${
                    matchType === 'contains' ? 'bg-blue-100 text-blue-700' : 'bg-gray-200 text-gray-600'
                }`}>
                    {matchType === 'contains' ? 'Contains' : 'Exact'}
                </span>
            </div>
            <div className="text-xs text-green-700 mb-1">Trigger Keywords:</div>
            {keywords.length > 0 ? (
                <div className="flex flex-wrap gap-1">
                    {keywords.map((kw, i) => (
                        <span key={i} className="bg-green-200 text-green-800 text-xs px-2 py-0.5 rounded-full">{kw}</span>
                    ))}
                </div>
            ) : (
                <div className="bg-green-100 rounded-lg p-2 border border-green-200">
                    <span className="text-xs text-green-600 italic">Click to set keywords...</span>
                </div>
            )}
            <Handle type="source" position={Position.Bottom} className="!w-3 !h-3 !bg-green-500" />
        </div>
    );
}
