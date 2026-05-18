import { Handle, Position } from '@xyflow/react';

export default function TemplateNode({ data, selected }) {
    const templateName = data.templateName || '';

    return (
        <div className={`bg-orange-50 border-2 ${selected ? 'border-orange-500 shadow-lg' : 'border-orange-300'} rounded-xl p-4 min-w-[220px] shadow-sm`}>
            <Handle type="target" position={Position.Top} className="!w-3 !h-3 !bg-orange-500" />
            <div className="flex items-center gap-2 mb-2">
                <span className="text-lg">📋</span>
                <span className="font-bold text-orange-800 text-sm">TEMPLATE</span>
            </div>
            <div className="bg-white rounded-lg p-3 border border-orange-200">
                {templateName ? (
                    <p className="text-sm text-gray-700 font-medium">{templateName}</p>
                ) : (
                    <span className="text-xs text-gray-400 italic">Select a template...</span>
                )}
            </div>
            <Handle type="source" position={Position.Bottom} className="!w-3 !h-3 !bg-orange-500" />
        </div>
    );
}

export function TemplateNodePreview() {
    return (
        <div className="bg-orange-50 border-2 border-orange-300 rounded-xl p-3 min-w-[200px]">
            <div className="flex items-center gap-2 mb-2">
                <span className="text-lg">📋</span>
                <span className="font-bold text-orange-800 text-sm">TEMPLATE</span>
            </div>
            <div className="bg-white rounded p-2 border border-orange-200">
                <span className="text-xs text-gray-400 italic">Template message</span>
            </div>
        </div>
    );
}
