const nodeTypes = [
    { type: 'text', label: 'Text Message', icon: '💬', color: 'blue', description: 'Send text with optional buttons' },
    { type: 'template', label: 'Template', icon: '📋', color: 'orange', description: 'Send WhatsApp template' },
    { type: 'condition', label: 'Condition', icon: '🔀', color: 'yellow', description: 'Branch based on user input' },
];

export default function NodePalette({ onDragStart }) {
    return (
        <div className="w-60 bg-white border-r border-gray-200 flex flex-col">
            <div className="p-4 border-b border-gray-100">
                <h3 className="font-bold text-gray-800 text-sm">Node Palette</h3>
                <p className="text-xs text-gray-400 mt-0.5">Drag nodes onto canvas</p>
            </div>
            <div className="p-3 space-y-2 overflow-y-auto flex-1">
                <div className="mb-3">
                    <p className="text-xs text-gray-500 font-medium uppercase tracking-wider mb-2">Required</p>
                    <div
                        className="border-2 border-green-300 bg-green-50 rounded-xl p-3 cursor-grab active:cursor-grabbing hover:shadow-md transition-shadow"
                        onDragStart={(e) => onDragStart(e, 'keyword')}
                        draggable
                    >
                        <div className="flex items-center gap-2 mb-1">
                            <span className="text-lg">🔑</span>
                            <span className="font-bold text-green-800 text-sm">Start / Keyword</span>
                        </div>
                        <p className="text-xs text-green-600">Define trigger keywords</p>
                    </div>
                </div>
                <p className="text-xs text-gray-500 font-medium uppercase tracking-wider mb-2">Flow Nodes</p>
                {nodeTypes.map((nt) => (
                    <div
                        key={nt.type}
                        className={`border-2 border-${nt.color}-300 bg-${nt.color}-50 rounded-xl p-3 cursor-grab active:cursor-grabbing hover:shadow-md transition-shadow`}
                        onDragStart={(e) => onDragStart(e, nt.type)}
                        draggable
                    >
                        <div className="flex items-center gap-2 mb-1">
                            <span className="text-lg">{nt.icon}</span>
                            <span className={`font-bold text-${nt.color}-800 text-sm`}>{nt.label}</span>
                        </div>
                        <p className={`text-xs text-${nt.color}-600`}>{nt.description}</p>
                    </div>
                ))}
            </div>
            <div className="p-3 border-t border-gray-100">
                <p className="text-[10px] text-gray-400 text-center">
                    Right-click on canvas for quick add
                </p>
            </div>
        </div>
    );
}
