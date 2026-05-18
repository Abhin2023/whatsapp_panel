<?php

namespace App\Http\Services\Meta;

use App\Models\WhatsappBusinessAccount;
use App\Models\WhatsappConversation;
use App\Models\WhatsappMessage;
use App\Models\WhatsappContact;
use App\Models\WhatsappAnalytic;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Http;

class MessagingService
{
    private GraphApiService $graphApi;
    private TokenService $tokenService;

    public function __construct(GraphApiService $graphApi, TokenService $tokenService)
    {
        $this->graphApi = $graphApi;
        $this->tokenService = $tokenService;
    }

    public function sendMessage(int $wabaId, string $to, string $message, ?string $templateName = null): array
    {
        $waba = WhatsappBusinessAccount::find($wabaId);

        if (!$waba) {
            return ['success' => false, 'error' => 'WABA not found'];
        }

        $decryptedToken = $this->tokenService->decryptToken($waba->access_token);

        $response = $this->graphApi->post("{$waba->phone_number_id}/messages", $decryptedToken, [
            'messaging_product' => 'whatsapp',
            'to' => $to,
            'type' => $templateName ? 'template' : 'text',
            'text' => $templateName ? null : ['body' => $message],
            'template' => $templateName ? [
                'name' => $templateName,
                'language' => ['code' => 'en_US']
            ] : null,
        ]);

        if (isset($response['error'])) {
            Log::error('Failed to send message', [
                'phone_number_id' => $waba->phone_number_id,
                'to' => $to,
                'error' => $response['error'],
            ]);
            return ['success' => false, 'error' => $response['error']];
        }

        $conversation = $this->getOrCreateConversation($waba->id, $to);

        $this->storeMessage($conversation->id, $response['messages'][0]['id'] ?? null, 'business', $message, 'text', false);

        $this->updateAnalytics($waba->id, 'messages_sent');

        Log::info('Message sent', [
            'message_id' => $response['messages'][0]['id'] ?? null,
            'to' => $to,
        ]);

        return [
            'success' => true,
            'message_id' => $response['messages'][0]['id'] ?? null,
        ];
    }

    public function sendTemplateMessage(int $wabaId, string $to, string $templateName, array $components = []): array
    {
        $waba = WhatsappBusinessAccount::find($wabaId);

        if (!$waba) {
            return ['success' => false, 'error' => 'WABA not found'];
        }

        $decryptedToken = $this->tokenService->decryptToken($waba->access_token);

        $payload = [
            'messaging_product' => 'whatsapp',
            'to' => $to,
            'type' => 'template',
            'template' => [
                'name' => $templateName,
                'language' => ['code' => 'en_US'],
            ],
        ];

        if (!empty($components)) {
            $payload['template']['components'] = $components;
        }

        $response = $this->graphApi->post("{$waba->phone_number_id}/messages", $decryptedToken, $payload);

        if (isset($response['error'])) {
            Log::error('Failed to send template message', [
                'phone_number_id' => $waba->phone_number_id,
                'template' => $templateName,
                'error' => $response['error'],
            ]);
            return ['success' => false, 'error' => $response['error']];
        }

        $conversation = $this->getOrCreateConversation($waba->id, $to);

        $this->storeMessage($conversation->id, $response['messages'][0]['id'] ?? null, 'business', $templateName, 'template', false);

        $this->updateAnalytics($waba->id, 'templates_used');

        return [
            'success' => true,
            'message_id' => $response['messages'][0]['id'] ?? null,
        ];
    }

    public function handleIncomingMessage(array $payload, ?int $wabaId = null): void
    {
        $entry = $payload['entry'] ?? [];
        
        foreach ($entry as $entryData) {
            $changes = $entryData['changes'] ?? [];
            
            foreach ($changes as $change) {
                $value = $change['value'] ?? [];
                $messages = $value['messages'] ?? [];
                
                foreach ($messages as $msg) {
                    $this->processIncomingMessage($value, $msg, $wabaId);
                }
            }
        }
    }

    private function processIncomingMessage(array $value, array $message, ?int $wabaId = null): void
    {
        $from = $message['from'] ?? null;
        $msgBody = $message['text']['body'] ?? $message['image']['caption'] ?? 'Media message';
        $msgId = $message['id'] ?? null;
        $type = $message['type'] ?? 'text';

        if (!$from || !$msgId) {
            return;
        }

        if (!$wabaId) {
            $phoneNumberId = $value['metadata']['phone_number_id'] ?? null;
            $phoneNumber = \App\Models\WhatsappPhoneNumber::where('phone_number_id', $phoneNumberId)->first();
            if (!$phoneNumber) {
                return;
            }
            $wabaId = $phoneNumber->waba->id;
        }

        $phoneNumberId = $value['metadata']['phone_number_id'] ?? null;
        
        $conversation = $this->getOrCreateConversation($wabaId, $from, $phoneNumberId);

        $this->storeMessage($conversation->id, $msgId, 'customer', $msgBody, $type, true);
        
        $this->processContact($wabaId, $from, $value);

        $contact = \App\Models\WhatsappContact::where('whatsapp_business_account_id', $wabaId)
            ->where('phone', $from)->first();
        if ($contact?->name && $conversation->customer_name !== $contact->name) {
            $conversation->update(['customer_name' => $contact->name]);
        }

        $this->updateAnalytics($wabaId, 'messages_received');

        Log::info('Incoming message processed', [
            'message_id' => $msgId,
            'from' => $from,
            'conversation_id' => $conversation->id,
        ]);
    }

    private function getOrCreateConversation(int $wabaId, string $phone, ?string $phoneNumberId = null): WhatsappConversation
    {
        $conversation = WhatsappConversation::firstOrCreate(
            [
                'whatsapp_business_account_id' => $wabaId,
                'customer_phone' => $phone,
            ],
            [
                'phone_number_id' => $phoneNumberId,
                'status' => 'open',
                'last_message_at' => now(),
            ]
        );

        if ($conversation->wasRecentlyCreated) {
            $this->updateAnalytics($wabaId, 'conversations_started');
        } else {
            $conversation->update([
                'last_message_at' => now(),
                'status' => 'open',
            ]);
        }

        return $conversation;
    }

    private function storeMessage(int $conversationId, ?string $messageId, string $from, string $body, string $type, bool $isIncoming): void
    {
        WhatsappMessage::create([
            'conversation_id' => $conversationId,
            'message_id' => $messageId,
            'from' => $from,
            'body' => $body,
            'type' => $type,
            'is_incoming' => $isIncoming,
            'sent_at' => $isIncoming ? now() : null,
            'status' => $isIncoming ? 'received' : 'sent',
        ]);

        if ($isIncoming) {
            WhatsappConversation::where('id', $conversationId)->increment('unread_count');
        }
    }

    private function processContact(int $wabaId, string $phone, array $value): void
    {
        $name = null;
        $contacts = $value['contacts'] ?? [];
        if (isset($contacts[0]['profile']['name'])) {
            $name = $contacts[0]['profile']['name'];
        }

        WhatsappContact::updateOrCreate(
            ['whatsapp_business_account_id' => $wabaId, 'phone' => $phone],
            ['name' => $name]
        );
    }

    private function updateAnalytics(int $wabaId, string $metric): void
    {
        $today = now()->toDateString();

        $column = match ($metric) {
            'messages_sent' => 'messages_sent',
            'messages_received' => 'messages_received',
            'conversations_started' => 'conversations_started',
            'conversations_ended' => 'conversations_ended',
            'templates_used' => 'templates_used',
            default => null,
        };

        if (!$column) return;

        \DB::statement("
            INSERT INTO whatsapp_analytics (whatsapp_business_account_id, date, {$column}, created_at, updated_at)
            VALUES (?, ?, 1, NOW(), NOW())
            ON DUPLICATE KEY UPDATE {$column} = {$column} + 1, updated_at = NOW()
        ", [$wabaId, $today]);
    }

    public function getConversations(int $wabaId, ?string $status = null): array
    {
        $query = WhatsappConversation::where('whatsapp_business_account_id', $wabaId)
            ->with(['lastMessage', 'lastIncomingMessage'])
            ->orderBy('last_message_at', 'desc');

        if ($status) {
            $query->where('status', $status);
        }

        $conversations = $query->limit(200)->get();

        $phones = $conversations->pluck('customer_phone')->filter()->unique()->values()->toArray();
        $contactNames = [];
        if (!empty($phones)) {
            $contactNames = \App\Models\WhatsappContact::where('whatsapp_business_account_id', $wabaId)
                ->whereIn('phone', $phones)
                ->pluck('name', 'phone')
                ->toArray();
        }

        return $conversations->map(function ($conv) use ($contactNames) {
            $lastMsg = $conv->lastMessage;
            $lastIncoming = $conv->lastIncomingMessage;
            $lastIncomingAt = $lastIncoming?->created_at;
            $canText = $lastIncomingAt && $lastIncomingAt->diffInHours(now()) < 24;
            $customerName = $conv->customer_name ?: ($contactNames[$conv->customer_phone] ?? null);
            return [
                'id' => $conv->id,
                'customer_phone' => $conv->customer_phone,
                'customer_name' => $customerName,
                'status' => $conv->status,
                'last_message' => $lastMsg?->body,
                'last_message_at' => $conv->last_message_at,
                'last_incoming_at' => $lastIncomingAt,
                'can_text' => $canText,
                'unread_count' => $conv->unread_count,
            ];
        })->toArray();
    }

    public function getConversationMessages(int $conversationId): array
    {
        return WhatsappMessage::where('conversation_id', $conversationId)
            ->orderBy('created_at', 'asc')
            ->limit(200)
            ->get()
            ->map(function ($msg) {
                return [
                    'id' => $msg->id,
                    'from' => $msg->from,
                    'body' => $msg->body,
                    'type' => $msg->type,
                    'media_url' => $msg->media_url,
                    'is_incoming' => $msg->is_incoming,
                    'sent_at' => $msg->sent_at,
                    'status' => $msg->status,
                ];
            })->toArray();
    }
}