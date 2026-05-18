import { useState, useCallback, useRef, useEffect } from 'react';
import {
    ReactFlow,
    useNodesState,
    useEdgesState,
    addEdge,
    useReactFlow,
    Background,
    Controls,
    MiniMap,
    Panel,
    ReactFlowProvider,
    SelectionMode,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import KeywordNode from './nodes/KeywordNode';
import TextNode from './nodes/TextNode';
import TemplateNode from './nodes/TemplateNode';
import ConditionNode from './nodes/ConditionNode';
import NodePalette from './NodePalette';
import PropertiesPanel from './PropertiesPanel';

const nodeTypes = {
    keyword: KeywordNode,
    text: TextNode,
    template: TemplateNode,
    condition: ConditionNode,
};

const defaultEdgeOptions = {
    animated: true,
    style: { stroke: '#94a3b8', strokeWidth: 2 },
};

function FlowBuilderContent({
    bot,
    onSave,
    onActivate,
    onDeactivate,
    onExport,
    onBack,
    availableTemplates,
}) {
    const reactFlowWrapper = useRef(null);
    const { screenToFlowPosition } = useReactFlow();
    const [nodes, setNodes, onNodesChange] = useNodesState(bot?.nodes || []);
    const [edges, setEdges, onEdgesChange] = useEdgesState(bot?.edges || []);
    const [selectedNode, setSelectedNode] = useState(null);
    const [botName, setBotName] = useState(bot?.name || '');
    const [botStatus, setBotStatus] = useState(bot?.status || 'draft');
    const [contextMenu, setContextMenu] = useState(null);
    const [saving, setSaving] = useState(false);
    const [importing, setImporting] = useState(false);

    const onConnect = useCallback(
        (params) => {
            setEdges((eds) => addEdge({
                ...params,
                animated: true,
                style: { stroke: '#3b82f6', strokeWidth: 2 },
            }, eds));
            if (params.sourceHandle && params.sourceHandle.startsWith('btn-')) {
                const btnIndex = parseInt(params.sourceHandle.replace('btn-', ''));
                setNodes((nds) => nds.map((n) => {
                    if (n.id === params.source) {
                        const buttons = [...(n.data.buttons || [])];
                        if (buttons[btnIndex]) {
                            buttons[btnIndex] = { ...buttons[btnIndex], targetNodeId: params.target };
                        }
                        return { ...n, data: { ...n.data, buttons } };
                    }
                    return n;
                }));
                setSelectedNode((prev) => {
                    if (prev?.id === params.source) {
                        const buttons = [...(prev.data.buttons || [])];
                        if (buttons[btnIndex]) {
                            buttons[btnIndex] = { ...buttons[btnIndex], targetNodeId: params.target };
                        }
                        return { ...prev, data: { ...prev.data, buttons } };
                    }
                    return prev;
                });
            }
        },
        [setEdges, setNodes],
    );

    const onSelectionChange = useCallback(({ nodes }) => {
        setSelectedNode(nodes[0] || null);
    }, []);

    const onNodesDelete = useCallback((deletedNodes) => {
        setSelectedNode((prev) => {
            if (deletedNodes.some(n => n.id === prev?.id)) return null;
            return prev;
        });
    }, []);

    const onPaneClick = useCallback(() => {
        setSelectedNode(null);
        setContextMenu(null);
    }, []);

    const onNodeContextMenu = useCallback((event, node) => {
        event.preventDefault();
        setContextMenu({ x: event.clientX, y: event.clientY, nodeId: node.id });
    }, []);

    const onPaneContextMenu = useCallback((event) => {
        event.preventDefault();
        setContextMenu({ x: event.clientX, y: event.clientY, nodeId: null });
    }, []);

    const closeContextMenu = useCallback(() => {
        setContextMenu(null);
    }, []);

    const generateId = (type) => `${type}-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;

    const addNode = useCallback((type, position) => {
        const defaultData = {
            keyword: { label: 'Start', keywords: [] },
            text: { label: 'Text', message: 'Enter your message here', buttons: [] },
            template: { label: 'Template', templateName: '' },
            condition: { label: 'Condition', question: '', operator: 'contains', value: '' },
        };

        const newNode = {
            id: generateId(type),
            type,
            position,
            data: defaultData[type] || {},
        };

        setNodes((nds) => [...nds, newNode]);
    }, [setNodes]);

    const onDragOver = useCallback((event) => {
        event.preventDefault();
        event.dataTransfer.dropEffect = 'move';
    }, []);

    const onDrop = useCallback(
        (event) => {
            event.preventDefault();
            const type = event.dataTransfer.getData('application/reactflow');
            if (!type || !reactFlowWrapper.current) return;

            const position = screenToFlowPosition({
                x: event.clientX,
                y: event.clientY,
            });

            addNode(type, position);
        },
        [screenToFlowPosition, addNode],
    );

    const onDragStart = (event, type) => {
        event.dataTransfer.setData('application/reactflow', type);
        event.dataTransfer.effectAllowed = 'move';
    };

    const handleNodeUpdate = useCallback((nodeId, newData) => {
        setNodes((nds) =>
            nds.map((n) => (n.id === nodeId ? { ...n, data: newData } : n))
        );
        setSelectedNode((prev) =>
            prev?.id === nodeId ? { ...prev, data: newData } : prev
        );
    }, [setNodes]);

    const deleteSelected = useCallback(() => {
        if (selectedNode) {
            setNodes((nds) => nds.filter((n) => n.id !== selectedNode.id));
            setEdges((eds) => eds.filter((e) => e.source !== selectedNode.id && e.target !== selectedNode.id));
            setSelectedNode(null);
        }
        closeContextMenu();
    }, [selectedNode, setNodes, setEdges, closeContextMenu]);

    const duplicateNode = useCallback(() => {
        if (!selectedNode) return;
        const newNode = {
            ...selectedNode,
            id: generateId(selectedNode.type),
            position: { x: selectedNode.position.x + 50, y: selectedNode.position.y + 50 },
        };
        setNodes((nds) => [...nds, newNode]);
        closeContextMenu();
    }, [selectedNode, setNodes, closeContextMenu]);

    const handleSave = async () => {
        setSaving(true);
        try {
            const keywordNode = nodes.find(n => n.type === 'keyword');
            const keywords = keywordNode?.data?.keywords || [];
            const keywordMatchType = keywordNode?.data?.matchType || 'exact';
            await onSave({
                name: botName,
                keywords,
                keyword_match_type: keywordMatchType,
                nodes: nodes.map(({ id, type, position, data }) => ({ id, type, position, data })),
                edges: edges.map(({ id, source, target, sourceHandle, targetHandle }) => ({
                    id, source, target, sourceHandle, targetHandle,
                })),
            });
        } finally {
            setSaving(false);
        }
    };

    const handleImport = (event) => {
        const file = event.target.files?.[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const data = JSON.parse(e.target.result);
                if (data.nodes) setNodes(data.nodes);
                if (data.edges) setEdges(data.edges);
                if (data.name) setBotName(data.name);
            } catch (err) {
                alert('Invalid JSON file');
            }
        };
        reader.readAsText(file);
        setImporting(false);
    };

    useEffect(() => {
        if (bot) {
            setBotName(bot.name || '');
            setBotStatus(bot.status || 'draft');
            setNodes(bot.nodes || []);
            setEdges(bot.edges || []);
        }
    }, [bot]);

    return (
        <div className="flex flex-1 h-full">
            <NodePalette onDragStart={onDragStart} />

            <div className="flex-1 flex flex-col">
                <div className="bg-white border-b border-gray-200 px-4 py-2 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <button
                            onClick={onBack}
                            className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-600"
                            title="Back to list"
                        >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                            </svg>
                        </button>
                        <input
                            type="text"
                            value={botName}
                            onChange={(e) => setBotName(e.target.value)}
                            className="font-bold text-gray-800 bg-transparent border-none focus:outline-none focus:ring-2 focus:ring-blue-500 rounded px-2 py-1"
                            placeholder="Chatbot Name"
                        />
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                            botStatus === 'active' ? 'bg-green-100 text-green-700' :
                            botStatus === 'inactive' ? 'bg-red-100 text-red-700' :
                            'bg-gray-100 text-gray-600'
                        }`}>
                            {botStatus}
                        </span>
                    </div>
                    <div className="flex items-center gap-2">
                        <input
                            type="file"
                            accept=".json"
                            onChange={handleImport}
                            className="hidden"
                            id="import-input"
                        />
                        <label
                            htmlFor="import-input"
                            className="px-3 py-1.5 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 cursor-pointer"
                        >
                            Import
                        </label>
                        <button
                            onClick={onExport}
                            className="px-3 py-1.5 text-sm border border-gray-300 rounded-lg hover:bg-gray-50"
                        >
                            Export
                        </button>
                        {botStatus === 'active' ? (
                            <button
                                onClick={() => onDeactivate(bot.id)}
                                className="px-3 py-1.5 text-sm bg-red-500 text-white rounded-lg hover:bg-red-600"
                            >
                                Deactivate
                            </button>
                        ) : botStatus !== 'active' && bot.id ? (
                            <button
                                onClick={() => onActivate(bot.id)}
                                className="px-3 py-1.5 text-sm bg-green-500 text-white rounded-lg hover:bg-green-600"
                            >
                                Activate
                            </button>
                        ) : null}
                        <button
                            onClick={handleSave}
                            disabled={saving}
                            className="px-4 py-1.5 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
                        >
                            {saving ? 'Saving...' : 'Save'}
                        </button>
                    </div>
                </div>

                <div className="flex-1 relative" ref={reactFlowWrapper}>
                    <ReactFlow
                        nodes={nodes}
                        edges={edges}
                        onNodesChange={onNodesChange}
                        onEdgesChange={onEdgesChange}
                        onConnect={onConnect}
                        onSelectionChange={onSelectionChange}
                        onNodesDelete={onNodesDelete}
                        onPaneClick={onPaneClick}
                        onNodeContextMenu={onNodeContextMenu}
                        onPaneContextMenu={onPaneContextMenu}
                        onDragOver={onDragOver}
                        onDrop={onDrop}
                        nodeTypes={nodeTypes}
                        defaultEdgeOptions={defaultEdgeOptions}
                        selectionMode={SelectionMode.Partial}
                        fitView
                        deleteKeyCode={['Backspace', 'Delete']}
                        multiSelectionKeyCode="Shift"
                        className="bg-[#f8fafc]"
                    >
                        <Background color="#e2e8f0" gap={20} size={1} />
                        <Controls className="!shadow-md !rounded-lg" />
                        <MiniMap
                            nodeStrokeColor="#6b7280"
                            nodeColor={(node) => {
                                const colors = { keyword: '#22c55e', text: '#3b82f6', template: '#f97316', condition: '#eab308' };
                                return colors[node.type] || '#94a3b8';
                            }}
                            maskColor="rgba(0,0,0,0.1)"
                            className="!shadow-md !rounded-lg"
                        />
                    </ReactFlow>

                    {contextMenu && (
                        <div
                            className="fixed z-50 bg-white rounded-xl shadow-xl border border-gray-200 py-1 min-w-[180px]"
                            style={{ left: contextMenu.x, top: contextMenu.y }}
                        >
                            {contextMenu.nodeId && (
                                <>
                                    <button
                                        onClick={() => { deleteSelected(); }}
                                        className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 flex items-center gap-2"
                                    >
                                        <span>🗑️</span> Delete Node
                                    </button>
                                    <button
                                        onClick={duplicateNode}
                                        className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2"
                                    >
                                        <span>📋</span> Duplicate
                                    </button>
                                    <div className="border-t border-gray-100 my-1" />
                                </>
                            )}
                            <button
                                onClick={() => { addNode('text', { x: contextMenu.x - 100, y: contextMenu.y - 50 }); closeContextMenu(); }}
                                className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2"
                            >
                                <span>💬</span> Add Text Node
                            </button>
                            <button
                                onClick={() => { addNode('template', { x: contextMenu.x - 100, y: contextMenu.y - 50 }); closeContextMenu(); }}
                                className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2"
                            >
                                <span>📋</span> Add Template Node
                            </button>
                            <button
                                onClick={() => { addNode('condition', { x: contextMenu.x - 100, y: contextMenu.y - 50 }); closeContextMenu(); }}
                                className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2"
                            >
                                <span>🔀</span> Add Condition Node
                            </button>
                        </div>
                    )}
                </div>
            </div>

            <PropertiesPanel
                node={selectedNode}
                onUpdate={handleNodeUpdate}
                onDelete={deleteSelected}
                availableTemplates={availableTemplates}
            />
        </div>
    );
}

export default function FlowBuilder(props) {
    return (
        <ReactFlowProvider>
            <FlowBuilderContent {...props} />
        </ReactFlowProvider>
    );
}
