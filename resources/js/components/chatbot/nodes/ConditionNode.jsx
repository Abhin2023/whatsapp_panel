import { Handle, Position } from '@xyflow/react';

export default function ConditionNode({ data, selected }) {
    const operator = data.operator || 'contains';
    const value = data.value || '';
    const question = data.question || '';

    return (
        <div className={`bg-yellow-50 border-2 ${selected ? 'border-yellow-500 shadow-lg' : 'border-yellow-300'} rounded-xl p-4 min-w-[220px] shadow-sm`}>
            <Handle type="target" position={Position.Top} className="!w-3 !h-3 !bg-yellow-500" />
            <div className="flex items-center gap-2 mb-2">
                <span className="text-lg">🔀</span>
                <span className="font-bold text-yellow-800 text-sm">CONDITION</span>
            </div>
            {question && (
                <div className="bg-yellow-100 rounded-lg p-2 mb-2 border border-yellow-200">
                    <p className="text-xs text-yellow-800">{question}</p>
                </div>
            )}
            <div className="bg-white rounded-lg p-2 border border-yellow-200 text-center">
                <span className="text-xs text-yellow-700 font-mono">
                    {value ? `If input ${operator} "${value}"` : 'Set condition...'}
                </span>
            </div>
            <Handle
                type="source"
                position={Position.Right}
                id="true"
                style={{ top: '50%' }}
                className="!w-3 !h-3 !bg-green-500 !border-2 !border-white"
            />
            <div className="absolute right-[-20px] top-[calc(50%-10px)] text-[10px] text-green-600 font-bold">YES</div>
            <Handle
                type="source"
                position={Position.Left}
                id="false"
                style={{ top: '50%' }}
                className="!w-3 !h-3 !bg-red-500 !border-2 !border-white"
            />
            <div className="absolute left-[-20px] top-[calc(50%-10px)] text-[10px] text-red-600 font-bold">NO</div>
        </div>
    );
}

export function ConditionNodePreview() {
    return (
        <div className="bg-yellow-50 border-2 border-yellow-300 rounded-xl p-3 min-w-[200px]">
            <div className="flex items-center gap-2 mb-2">
                <span className="text-lg">🔀</span>
                <span className="font-bold text-yellow-800 text-sm">CONDITION</span>
            </div>
            <div className="bg-white rounded p-2 border border-yellow-200 text-center">
                <span className="text-xs text-yellow-600">Yes / No branch</span>
            </div>
        </div>
    );
}
