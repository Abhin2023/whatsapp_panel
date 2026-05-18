import { Handle, Position } from '@xyflow/react';

export default function TextNode({ data, selected, id }) {
    const message = data.message || '';
    const buttons = data.buttons || [];

    return (
        <div className={`bg-blue-50 border-2 ${selected ? 'border-blue-500 shadow-lg' : 'border-blue-300'} rounded-xl p-4 min-w-[260px] shadow-sm`}>
            <Handle type="target" position={Position.Top} className="!w-3 !h-3 !bg-blue-500" />
            <div className="flex items-center gap-2 mb-2">
                <span className="text-lg">💬</span>
                <span className="font-bold text-blue-800 text-sm">TEXT MESSAGE</span>
            </div>
            <div className="bg-white rounded-lg p-3 border border-blue-200 mb-2">
                <p className="text-sm text-gray-700 whitespace-pre-wrap">{message || <span className="text-gray-400 italic">Click to edit message...</span>}</p>
            </div>
            {buttons.length > 0 && (
                <div className="space-y-1 mt-2">
                    <p className="text-xs text-blue-600 font-medium">Buttons:</p>
                    {buttons.map((btn, i) => (
                        <div key={i} className="bg-white border border-blue-200 rounded-lg px-3 py-1.5 flex items-center justify-between text-sm">
                            <span className="flex items-center gap-1 flex-1 mr-2 truncate">
                                {btn.type === 'url' ? <span className="text-purple-500">🔗</span> : <span className="text-blue-500">↩️</span>}
                                <span className="text-gray-700">{btn.title || 'Button'}</span>
                            </span>
                            {btn.type === 'url' ? (
                                <span className="text-xs text-purple-500 truncate max-w-[100px]">{btn.url || 'No URL'}</span>
                            ) : btn.targetNodeId ? (
                                <span className="text-xs text-blue-500 ml-1">→ {btn.targetNodeId.substring(0, 8)}</span>
                            ) : null}
                        </div>
                    ))}
                </div>
            )}
            <Handle
                type="source"
                position={Position.Bottom}
                className="!w-3 !h-3 !bg-blue-500"
            />
            {buttons.map((btn, i) => (
                btn.type !== 'url' && (
                    <Handle
                        key={`btn-${i}`}
                        type="source"
                        position={Position.Right}
                        id={`btn-${i}`}
                        style={{ top: `${100 + i * 36}px` }}
                        className="!w-3 !h-3 !bg-orange-500 !border-2 !border-white"
                    />
                )
            ))}
        </div>
    );
}

export function TextNodePreview() {
    return (
        <div className="bg-blue-50 border-2 border-blue-300 rounded-xl p-3 min-w-[200px]">
            <div className="flex items-center gap-2 mb-2">
                <span className="text-lg">💬</span>
                <span className="font-bold text-blue-800 text-sm">TEXT</span>
            </div>
            <div className="bg-white rounded p-2 border border-blue-200">
                <p className="text-xs text-gray-400 italic">Message with buttons...</p>
            </div>
        </div>
    );
}
