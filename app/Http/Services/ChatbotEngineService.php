<?php

namespace App\Http\Services;

use App\Models\Chatbot;
use App\Models\ChatbotSession;
use App\Models\WhatsappBusinessAccount;
use App\Http\Services\Meta\GraphApiService;
use App\Http\Services\Meta\TokenService;
use Illuminate\Support\Facades\Log;

class ChatbotEngineService
{
    private GraphApiService $graphApi;
    private TokenService $tokenService;

    public function __construct()
    {
        $this->graphApi = new GraphApiService();
        $this->tokenService = new TokenService($this->graphApi);
    }

    public function processIncomingMessage(int $wabaId, string $from, string $message, string $messageType = 'text', ?string $buttonReplyId = null): void
    {
        $activeBots = Chatbot::where('whatsapp_business_account_id', $wabaId)
            ->where('status', 'active')
            ->get();

        Log::info('ChatbotEngine: processing incoming message', [
            'waba_id' => $wabaId,
            'from' => $from,
            'message' => substr($message, 0, 100),
            'active_bots_count' => $activeBots->count(),
        ]);

        if ($activeBots->isEmpty()) return;

        $waba = WhatsappBusinessAccount::find($wabaId);
        if (!$waba) return;

        $existingSession = ChatbotSession::whereHas('chatbot', fn($q) => $q->where('whatsapp_business_account_id', $wabaId))
            ->where('phone', $from)
            ->where('status', 'active')
            ->with('chatbot')
            ->latest('last_interaction_at')
            ->first();

        if ($existingSession && $existingSession->chatbot->isActive()) {
            $this->continueSession($existingSession, $message, $messageType, $buttonReplyId, $waba);
            return;
        }

        if ($buttonReplyId) {
            $this->handleButtonResponse($from, $buttonReplyId, $message, $waba);
            return;
        }

        foreach ($activeBots as $bot) {
            Log::info('ChatbotEngine: checking keyword match', [
                'bot_id' => $bot->id,
                'bot_name' => $bot->name,
                'bot_keywords' => $bot->keywords,
                'match_type' => $bot->keyword_match_type ?? 'exact',
                'message' => substr($message, 0, 100),
            ]);
            if ($bot->matchKeyword($message)) {
                Log::info('ChatbotEngine: keyword matched, starting session', [
                    'bot_id' => $bot->id,
                    'bot_name' => $bot->name,
                ]);
                $this->startBotSession($bot, $from, $message, $waba);
                return;
            }
        }
    }

    private function startBotSession(Chatbot $bot, string $from, string $message, WhatsappBusinessAccount $waba): void
    {
        $session = ChatbotSession::create([
            'chatbot_id' => $bot->id,
            'phone' => $from,
            'current_node_id' => null,
            'context' => ['last_input' => $message],
            'status' => 'active',
            'last_interaction_at' => now(),
        ]);

        Log::info('ChatbotEngine: session started', [
            'session_id' => $session->id,
            'bot_id' => $bot->id,
            'bot_name' => $bot->name,
            'phone' => $from,
        ]);

        $nextNode = $bot->getFirstNodeAfterStart();
        if ($nextNode) {
            $session->update(['current_node_id' => $nextNode['id']]);
            $this->executeNode($nextNode, $session, $waba);
        } else {
            Log::warning('ChatbotEngine: no next node after start', [
                'bot_id' => $bot->id,
                'bot_name' => $bot->name,
            ]);
        }
    }

    private function continueSession(ChatbotSession $session, string $message, string $messageType, ?string $buttonReplyId, WhatsappBusinessAccount $waba): void
    {
        $context = $session->context ?? [];
        $context['last_input'] = $message;

        $bot = $session->chatbot;

        if ($buttonReplyId) {
            $parts = explode(':', $buttonReplyId);
            $sourceNodeId = $parts[0] ?? null;
            $btnIndex = $parts[2] ?? null;

            if ($sourceNodeId && $btnIndex !== null) {
                $sourceNode = $bot->getNodeById($sourceNodeId);
                $buttonData = $sourceNode['data']['buttons'][(int)$btnIndex] ?? null;

                if ($buttonData) {
                    if (($buttonData['type'] ?? 'reply') === 'url') {
                        $url = $buttonData['url'] ?? '';
                        $btnTitle = $buttonData['title'] ?? 'Visit';
                        $text = ($sourceNode['data']['message'] ?? '') . "\n\n" . $btnTitle . ': ' . $url;
                        $this->sendMessage($waba, $session->phone, $text);
                        $session->update([
                            'status' => 'completed',
                            'context' => $context,
                            'last_interaction_at' => now(),
                        ]);
                        return;
                    }

                    $targetNodeId = $buttonData['targetNodeId'] ?? null;
                    if ($targetNodeId) {
                        $targetNode = $bot->getNodeById($targetNodeId);
                        if ($targetNode) {
                            $session->update([
                                'current_node_id' => $targetNodeId,
                                'context' => $context,
                                'last_interaction_at' => now(),
                            ]);
                            $this->executeNode($targetNode, $session, $waba);
                            return;
                        }
                    }
                }
            }

            $this->moveToFallback($session, $bot, $waba);
            return;
        }

        $currentNodeId = $session->current_node_id;
        $currentNode = $currentNodeId ? $bot->getNodeById($currentNodeId) : null;

        if ($currentNode && ($currentNode['type'] ?? '') === 'condition') {
            $nextNodeId = $this->evaluateCondition($currentNode, $message, $context, $bot);
            if ($nextNodeId) {
                $targetNode = $bot->getNodeById($nextNodeId);
                if ($targetNode) {
                    $session->update([
                        'current_node_id' => $nextNodeId,
                        'context' => $context,
                        'last_interaction_at' => now(),
                    ]);
                    $this->executeNode($targetNode, $session, $waba);
                    return;
                }
            }
        }

        $nextNodeId = $this->getDefaultNextNode($currentNodeId, $bot);
        if ($nextNodeId) {
            $targetNode = $bot->getNodeById($nextNodeId);
            if ($targetNode) {
                $session->update([
                    'current_node_id' => $nextNodeId,
                    'context' => $context,
                    'last_interaction_at' => now(),
                ]);
                $this->executeNode($targetNode, $session, $waba);
                return;
            }
        }

        $session->update([
            'status' => 'completed',
            'context' => $context,
            'last_interaction_at' => now(),
        ]);
    }

    private function handleButtonResponse(string $from, string $buttonReplyId, string $message, WhatsappBusinessAccount $waba): void
    {
        $parts = explode(':', $buttonReplyId);
        $sourceNodeId = $parts[0] ?? null;
        $botId = $parts[1] ?? null;
        $btnIndex = $parts[2] ?? null;

        if (!$botId) return;

        $bot = Chatbot::find($botId);
        if (!$bot || !$bot->isActive()) return;

        $session = ChatbotSession::firstOrCreate(
            [
                'chatbot_id' => $bot->id,
                'phone' => $from,
                'status' => 'active',
            ],
            [
                'context' => ['last_input' => $message],
                'last_interaction_at' => now(),
            ]
        );

        if ($sourceNodeId && $btnIndex !== null) {
            $sourceNode = $bot->getNodeById($sourceNodeId);
            $buttonData = $sourceNode['data']['buttons'][(int)$btnIndex] ?? null;

            if ($buttonData) {
                if (($buttonData['type'] ?? 'reply') === 'url') {
                    $url = $buttonData['url'] ?? '';
                    $btnTitle = $buttonData['title'] ?? 'Visit';
                    $text = ($sourceNode['data']['message'] ?? '') . "\n\n" . $btnTitle . ': ' . $url;
                    $this->sendMessage($waba, $session->phone, $text);
                    $session->update([
                        'status' => 'completed',
                        'last_interaction_at' => now(),
                    ]);
                    return;
                }

                $targetNodeId = $buttonData['targetNodeId'] ?? null;
                if ($targetNodeId) {
                    $targetNode = $bot->getNodeById($targetNodeId);
                    if ($targetNode) {
                        $session->update([
                            'current_node_id' => $targetNodeId,
                            'last_interaction_at' => now(),
                        ]);
                        $this->executeNode($targetNode, $session, $waba);
                        return;
                    }
                }
            }
        }

        $session->update([
            'status' => 'completed',
            'last_interaction_at' => now(),
        ]);
    }

    private function executeNode(array $node, ChatbotSession $session, WhatsappBusinessAccount $waba): void
    {
        $type = $node['type'] ?? '';
        $data = $node['data'] ?? [];
        $to = $session->phone;

        match ($type) {
            'text' => $this->executeTextNode($data, $waba, $to, $node, $session),
            'template' => $this->executeTemplateNode($data, $waba, $to),
            'condition' => $this->executeConditionNode($data, $waba, $to, $node, $session),
            default => null,
        };
    }

    private function executeTextNode(array $data, WhatsappBusinessAccount $waba, string $to, array $node, ChatbotSession $session): void
    {
        $message = $data['message'] ?? '';
        $buttons = $data['buttons'] ?? [];
        $context = $session->context ?? [];

        $message = $this->substituteVariables($message, $context);

        $hasUrlButton = collect($buttons)->first(fn($b) => ($b['type'] ?? 'reply') === 'url');

        if ($hasUrlButton) {
            $url = $hasUrlButton['url'] ?? '';
            $btnTitle = $hasUrlButton['title'] ?? 'Visit';
            $text = $message . "\n\n" . $btnTitle . ': ' . $url;
            $this->sendMessage($waba, $to, $text);
            $session->update([
                'status' => 'completed',
                'last_interaction_at' => now(),
            ]);
            return;
        }

        if (empty($buttons)) {
            $this->sendMessage($waba, $to, $message);
        } else {
            $interactiveButtons = [];
            $botId = $session->chatbot_id;
            $nodeId = $node['id'];

            foreach ($buttons as $i => $btn) {
                $replyId = "{$nodeId}:{$botId}:{$i}";
                $interactiveButtons[] = [
                    'type' => 'reply',
                    'reply' => [
                        'id' => $replyId,
                        'title' => mb_substr($btn['title'] ?? 'Button', 0, 20),
                    ],
                ];
            }

            $this->sendInteractiveMessage($waba, $to, $message, $interactiveButtons);
        }
    }

    private function executeTemplateNode(array $data, WhatsappBusinessAccount $waba, string $to): void
    {
        $templateName = $data['templateName'] ?? '';
        if (empty($templateName)) return;

        $decryptedToken = $this->tokenService->decryptToken($waba->access_token);

        $payload = [
            'messaging_product' => 'whatsapp',
            'recipient_type' => 'individual',
            'to' => $to,
            'type' => 'template',
            'template' => [
                'name' => $templateName,
                'language' => ['code' => 'en_US'],
            ],
        ];

        $this->graphApi->post("{$waba->phone_number_id}/messages", $decryptedToken, $payload);
    }

    private function executeConditionNode(array $data, WhatsappBusinessAccount $waba, string $to, array $node, ChatbotSession $session): void
    {
        $question = $data['question'] ?? '';
        $this->sendMessage($waba, $to, $question);
    }

    private function sendMessage(WhatsappBusinessAccount $waba, string $to, string $message): void
    {
        $decryptedToken = $this->tokenService->decryptToken($waba->access_token);

        $this->graphApi->post("{$waba->phone_number_id}/messages", $decryptedToken, [
            'messaging_product' => 'whatsapp',
            'recipient_type' => 'individual',
            'to' => $to,
            'type' => 'text',
            'text' => ['body' => $message],
        ]);
    }

    private function sendInteractiveMessage(WhatsappBusinessAccount $waba, string $to, string $message, array $buttons): void
    {
        if (count($buttons) > 3) {
            $buttons = array_slice($buttons, 0, 3);
        }

        $decryptedToken = $this->tokenService->decryptToken($waba->access_token);

        $this->graphApi->post("{$waba->phone_number_id}/messages", $decryptedToken, [
            'messaging_product' => 'whatsapp',
            'recipient_type' => 'individual',
            'to' => $to,
            'type' => 'interactive',
            'interactive' => [
                'type' => 'button',
                'body' => ['text' => $message],
                'action' => [
                    'buttons' => $buttons,
                ],
            ],
        ]);
    }

    private function moveToFallback(ChatbotSession $session, Chatbot $bot, WhatsappBusinessAccount $waba): void
    {
        $currentNodeId = $session->current_node_id;
        $currentNode = $currentNodeId ? $bot->getNodeById($currentNodeId) : null;

        if ($currentNode) {
            $fallbackNodeId = $currentNode['data']['fallbackNodeId'] ?? null;
            if ($fallbackNodeId) {
                $fallbackNode = $bot->getNodeById($fallbackNodeId);
                if ($fallbackNode) {
                    $session->update(['current_node_id' => $fallbackNodeId]);
                    $this->executeNode($fallbackNode, $session, $waba);
                    return;
                }
            }
        }

        $nextNodeId = $this->getDefaultNextNode($currentNodeId, $bot);
        if ($nextNodeId) {
            $targetNode = $bot->getNodeById($nextNodeId);
            if ($targetNode) {
                $session->update(['current_node_id' => $nextNodeId]);
                $this->executeNode($targetNode, $session, $waba);
                return;
            }
        }

        $session->update(['status' => 'completed']);
    }

    private function getDefaultNextNode(?string $currentNodeId, Chatbot $bot): ?string
    {
        if (!$currentNodeId || empty($bot->edges)) return null;

        $edge = collect($bot->edges)->first(fn($e) => $e['source'] === $currentNodeId);
        return $edge ? $edge['target'] : null;
    }

    private function evaluateCondition(array $node, string $input, array $context, Chatbot $bot): ?string
    {
        $data = $node['data'] ?? [];
        $operator = $data['operator'] ?? 'contains';
        $compareValue = mb_strtolower(trim($data['value'] ?? ''));
        $input = mb_strtolower(trim($input));

        $matched = match ($operator) {
            'equals' => $input === $compareValue,
            'contains' => str_contains($input, $compareValue),
            'starts_with' => str_starts_with($input, $compareValue),
            'not_equals' => $input !== $compareValue,
            default => false,
        };

        $edges = $bot->edges ?? [];

        $trueEdge = collect($edges)->first(fn($e) =>
            $e['source'] === $node['id'] && ($e['sourceHandle'] ?? '') === 'true'
        );

        $falseEdge = collect($edges)->first(fn($e) =>
            $e['source'] === $node['id'] && ($e['sourceHandle'] ?? '') === 'false'
        );

        $defaultEdge = collect($edges)->first(fn($e) =>
            $e['source'] === $node['id']
        );

        if ($matched && $trueEdge) return $trueEdge['target'];
        if (!$matched && $falseEdge) return $falseEdge['target'];
        if ($defaultEdge) return $defaultEdge['target'];

        return null;
    }

    private function substituteVariables(string $text, array $context): string
    {
        return preg_replace_callback('/\{\{(\w+)\}\}/', function ($matches) use ($context) {
            $key = $matches[1];
            return $context[$key] ?? $matches[0];
        }, $text);
    }

    public function sendMediaMessage(WhatsappBusinessAccount $waba, string $to, string $mediaUrl, string $type = 'image', ?string $caption = null): void
    {
        $decryptedToken = $this->tokenService->decryptToken($waba->access_token);

        $payload = [
            'messaging_product' => 'whatsapp',
            'recipient_type' => 'individual',
            'to' => $to,
            'type' => $type,
            $type => [
                'link' => $mediaUrl,
            ],
        ];

        if ($caption) {
            $payload[$type]['caption'] = $caption;
        }

        $this->graphApi->post("{$waba->phone_number_id}/messages", $decryptedToken, $payload);
    }
}
