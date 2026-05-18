<?php

namespace App\Http\Controllers;

use App\Models\Chatbot;
use App\Models\WhatsappBusinessAccount;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Inertia\Inertia;

class ChatbotController extends Controller
{
    public function index()
    {
        $user = request()->user();
        $wabas = $user->tenant?->wabas ?? collect();

        $chatbots = Chatbot::whereIn('whatsapp_business_account_id', $wabas->pluck('id'))
            ->with('waba')
            ->orderBy('created_at', 'desc')
            ->get()
            ->map(function ($bot) {
                return [
                    'id' => $bot->id,
                    'name' => $bot->name,
                    'keywords' => $bot->keywords,
                    'status' => $bot->status,
                    'waba_name' => $bot->waba?->name ?? 'Unknown',
                    'created_at' => $bot->created_at?->diffForHumans(),
                ];
            });

        return Inertia::render('Chatbot', [
            'chatbots' => $chatbots,
            'wabas' => $wabas->map(fn($w) => ['id' => $w->id, 'name' => $w->name]),
        ]);
    }

    public function list(Request $request)
    {
        $user = $request->user();
        $wabas = $user->tenant?->wabas ?? collect();

        $chatbots = Chatbot::whereIn('whatsapp_business_account_id', $wabas->pluck('id'))
            ->with('waba')
            ->orderBy('created_at', 'desc')
            ->get()
            ->map(function ($bot) {
                return [
                    'id' => $bot->id,
                    'name' => $bot->name,
                    'keywords' => $bot->keywords,
                    'status' => $bot->status,
                    'waba_id' => $bot->whatsapp_business_account_id,
                    'created_at' => $bot->created_at?->toDateTimeString(),
                    'nodes_count' => count($bot->nodes ?? []),
                ];
            });

        return response()->json(['chatbots' => $chatbots]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'whatsapp_business_account_id' => 'required|exists:whatsapp_business_accounts,id',
            'keywords' => 'sometimes|array',
            'keywords.*' => 'string|max:100',
            'keyword_match_type' => 'sometimes|in:exact,contains',
        ]);

        $user = $request->user();

        $waba = WhatsappBusinessAccount::findOrFail($validated['whatsapp_business_account_id']);
        if ($waba->user_id !== $user->id) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        $keywordNodeId = 'keyword-' . Str::random(8);

        $defaultNodes = [
            [
                'id' => $keywordNodeId,
                'type' => 'keyword',
                'position' => ['x' => 300, 'y' => 50],
                'data' => [
                    'label' => 'Start',
                    'keywords' => $validated['keywords'] ?? [],
                    'matchType' => $validated['keyword_match_type'] ?? 'exact',
                ],
            ],
        ];

        $defaultEdges = [];

        $bot = Chatbot::create([
            'whatsapp_business_account_id' => $validated['whatsapp_business_account_id'],
            'created_by' => $user->id,
            'name' => $validated['name'],
            'keywords' => $validated['keywords'] ?? [],
            'keyword_match_type' => $validated['keyword_match_type'] ?? 'exact',
            'nodes' => $defaultNodes,
            'edges' => $defaultEdges,
            'status' => 'draft',
        ]);

        return response()->json([
            'success' => true,
            'chatbot' => $bot->fresh()->load('waba'),
        ]);
    }

    public function show($id)
    {
        $user = request()->user();
        $bot = Chatbot::with('waba')->findOrFail($id);

        $waba = $bot->waba;
        if (!$user->isSuperAdmin() && $waba->user_id !== $user->id) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        return response()->json([
            'chatbot' => [
                'id' => $bot->id,
                'name' => $bot->name,
                'keywords' => $bot->keywords,
                'status' => $bot->status,
                'nodes' => $bot->nodes,
                'edges' => $bot->edges,
                'waba_id' => $bot->whatsapp_business_account_id,
                'created_at' => $bot->created_at?->toDateTimeString(),
            ],
        ]);
    }

    public function update(Request $request, $id)
    {
        $user = $request->user();
        $bot = Chatbot::with('waba')->findOrFail($id);

        $waba = $bot->waba;
        if (!$user->isSuperAdmin() && $waba->user_id !== $user->id) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        $validated = $request->validate([
            'name' => 'sometimes|string|max:255',
            'keywords' => 'sometimes|array',
            'keywords.*' => 'string|max:100',
            'keyword_match_type' => 'sometimes|in:exact,contains',
            'nodes' => 'sometimes|array',
            'edges' => 'sometimes|array',
        ]);

        $updateData = [];

        if (isset($validated['name'])) $updateData['name'] = $validated['name'];
        if (isset($validated['keywords'])) $updateData['keywords'] = $validated['keywords'];
        if (isset($validated['keyword_match_type'])) $updateData['keyword_match_type'] = $validated['keyword_match_type'];
        if (isset($validated['nodes'])) $updateData['nodes'] = $validated['nodes'];
        if (isset($validated['edges'])) $updateData['edges'] = $validated['edges'];

        $bot->update($updateData);

        return response()->json([
            'success' => true,
            'chatbot' => $bot->fresh()->load('waba'),
        ]);
    }

    public function activate($id)
    {
        $user = request()->user();
        $bot = Chatbot::with('waba')->findOrFail($id);

        $waba = $bot->waba;
        if (!$user->isSuperAdmin() && $waba->user_id !== $user->id) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        $otherActive = Chatbot::where('whatsapp_business_account_id', $bot->whatsapp_business_account_id)
            ->where('status', 'active')
            ->where('id', '!=', $bot->id)
            ->exists();

        if ($otherActive) {
            return response()->json([
                'error' => 'Another chatbot is already active for this WhatsApp account. Deactivate it first.',
            ], 409);
        }

        $bot->update(['status' => 'active']);

        return response()->json(['success' => true, 'status' => 'active']);
    }

    public function deactivate($id)
    {
        $user = request()->user();
        $bot = Chatbot::with('waba')->findOrFail($id);

        $waba = $bot->waba;
        if (!$user->isSuperAdmin() && $waba->user_id !== $user->id) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        $bot->sessions()->where('status', 'active')->update(['status' => 'expired']);

        $bot->update(['status' => 'inactive']);

        return response()->json(['success' => true, 'status' => 'inactive']);
    }

    public function destroy($id)
    {
        $user = request()->user();
        $bot = Chatbot::with('waba')->findOrFail($id);

        $waba = $bot->waba;
        if (!$user->isSuperAdmin() && $waba->user_id !== $user->id) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        $bot->sessions()->delete();
        $bot->delete();

        return response()->json(['success' => true]);
    }

    public function export($id)
    {
        $user = request()->user();
        $bot = Chatbot::with('waba')->findOrFail($id);

        $waba = $bot->waba;
        if (!$user->isSuperAdmin() && $waba->user_id !== $user->id) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        $exportData = [
            'name' => $bot->name,
            'keywords' => $bot->keywords,
            'nodes' => $bot->nodes,
            'edges' => $bot->edges,
            'version' => '1.0',
            'exported_at' => now()->toIso8601String(),
        ];

        $filename = Str::slug($bot->name) . '-chatbot.json';

        return response()->json($exportData)
            ->header('Content-Disposition', 'attachment; filename="' . $filename . '"')
            ->header('Content-Type', 'application/json');
    }

    public function import(Request $request)
    {
        $validated = $request->validate([
            'file' => 'required|file|mimes:json,txt|max:2048',
            'whatsapp_business_account_id' => 'required|exists:whatsapp_business_accounts,id',
        ]);

        $user = $request->user();

        $waba = WhatsappBusinessAccount::findOrFail($validated['whatsapp_business_account_id']);
        if ($waba->user_id !== $user->id) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        $content = json_decode($request->file('file')->get(), true);

        if (!$content || !isset($content['nodes']) || !isset($content['edges'])) {
            return response()->json(['error' => 'Invalid chatbot JSON format'], 422);
        }

        $bot = Chatbot::create([
            'whatsapp_business_account_id' => $validated['whatsapp_business_account_id'],
            'created_by' => $user->id,
            'name' => $content['name'] ?? 'Imported Chatbot',
            'keywords' => $content['keywords'] ?? [],
            'nodes' => $content['nodes'],
            'edges' => $content['edges'],
            'status' => 'draft',
        ]);

        return response()->json([
            'success' => true,
            'chatbot' => $bot->fresh()->load('waba'),
        ]);
    }
}
