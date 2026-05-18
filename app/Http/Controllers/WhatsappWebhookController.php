<?php

namespace App\Http\Controllers;

use App\Http\Services\Meta\WebhookService;
use App\Http\Services\Meta\GraphApiService;
use App\Http\Services\Meta\MessagingService;
use App\Http\Services\Meta\TokenService;
use App\Models\WhatsappBusinessAccount;
use App\Models\WhatsappPhoneNumber;
use App\Jobs\UpdateCampaignRecipientStatusJob;
use App\Http\Services\ChatbotEngineService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\Log;

class WhatsappWebhookController extends Controller
{
    private WebhookService $webhookService;

    public function __construct()
    {
        $graphApi = new GraphApiService();
        $this->webhookService = new WebhookService($graphApi);
    }

    public function handle(Request $request, ?string $webhookToken = null)
    {
        $mode = $request->get('hub_mode');
        $token = $request->get('hub_verify_token');
        $challenge = $request->get('hub_challenge');

        if ($mode === 'subscribe') {
            return $this->handleVerification($request, $webhookToken);
        }

        $signature = $request->header('X-Hub-Signature-256');

        try {
            $payload = $request->all();

            $wabaRecord = null;
            if ($webhookToken) {
                $wabaRecord = WhatsappBusinessAccount::where('webhook_token', $webhookToken)->first();
                if (!$wabaRecord) {
                    Log::warning('Webhook received for unknown token', ['token' => $webhookToken]);
                    return response()->json(['error' => 'Not found'], 404);
                }

                if ($signature && $wabaRecord->app_secret) {
                    $appSecret = Crypt::decryptString($wabaRecord->app_secret);
                    $expectedSignature = 'sha256=' . hash_hmac('sha256', $request->getContent(), $appSecret);
                    if (!hash_equals($expectedSignature, $signature)) {
                        Log::warning('Webhook signature mismatch (app_secret may be incorrect)', [
                            'token' => $webhookToken,
                            'expected' => $expectedSignature,
                            'received' => $signature,
                        ]);
                    }
                }
            } else {
                if ($signature && !$this->webhookService->verifySignature($request->getContent(), $signature)) {
                    Log::warning('Invalid webhook signature');
                    return response()->json(['error' => 'Invalid signature'], 401);
                }
            }

            $wabaId = $wabaRecord?->id ?? $this->extractWabaId($payload);

            if ($wabaId) {
                $tokenService = new TokenService(new GraphApiService());
                $messagingService = new MessagingService(new GraphApiService(), $tokenService);
                $messagingService->handleIncomingMessage($payload, $wabaId);
            }

            $this->handleCampaignStatusUpdates($payload);

            $this->handleChatbotTriggers($payload, $wabaId);

            $result = $this->webhookService->processWebhook($payload, $wabaId);

            Log::info('Webhook received', [
                'event_count' => count($result['events'] ?? []),
                'waba_id' => $wabaId,
            ]);

            return response()->json(['success' => true]);
        } catch (\Exception $e) {
            Log::error('Webhook processing error', [
                'error' => $e->getMessage(),
            ]);
            return response()->json(['error' => 'Processing failed'], 500);
        }
    }

    private function handleVerification(Request $request, ?string $webhookToken = null): \Illuminate\Http\Response
    {
        $mode = $request->get('hub_mode');
        $token = $request->get('hub_verify_token');
        $challenge = $request->get('hub_challenge');

        if ($webhookToken) {
            $waba = WhatsappBusinessAccount::where('webhook_token', $webhookToken)->first();
            if ($waba && $token === $waba->webhook_token) {
                Log::info('Per-user webhook verified', ['token' => $webhookToken]);
                return response($challenge, 200)->header('Content-Type', 'text/plain');
            }
        }

        if ($token === config('meta.verify_token')) {
            Log::info('Webhook verified');
            return response($challenge, 200)->header('Content-Type', 'text/plain');
        }

        Log::warning('Webhook verification failed');
        return response('Verification failed', 403);
    }

    private function handleChatbotTriggers(array $payload, ?int $wabaId): void
    {
        if (!$wabaId) return;

        $entries = $payload['entry'] ?? [];
        $chatbotEngine = new ChatbotEngineService();

        foreach ($entries as $entry) {
            $changes = $entry['changes'] ?? [];
            foreach ($changes as $change) {
                $value = $change['value'] ?? [];
                $messages = $value['messages'] ?? [];

                foreach ($messages as $msg) {
                    $from = $msg['from'] ?? null;
                    $type = $msg['type'] ?? 'text';
                    $body = null;
                    $buttonReplyId = null;

                    if ($type === 'text') {
                        $body = $msg['text']['body'] ?? null;
                    } elseif ($type === 'interactive') {
                        $interactive = $msg['interactive'] ?? [];
                        $buttonReply = $interactive['button_reply'] ?? [];
                        $body = $buttonReply['title'] ?? $interactive['list_reply']['title'] ?? null;
                        $buttonReplyId = $buttonReply['id'] ?? null;
                    } elseif ($type === 'button') {
                        $body = $msg['button']['text'] ?? null;
                        $buttonReplyId = $msg['button']['payload'] ?? null;
                    } elseif (in_array($type, ['image', 'video', 'document', 'audio'])) {
                        $body = $msg[$type]['caption'] ?? "Media ($type)";
                    }

                    if ($from && $body !== null) {
                        $chatbotEngine->processIncomingMessage(
                            $wabaId,
                            $from,
                            $body,
                            $type,
                            $buttonReplyId
                        );
                    }
                }
            }
        }
    }

    private function handleCampaignStatusUpdates(array $payload): void
    {
        $entries = $payload['entry'] ?? [];
        foreach ($entries as $entry) {
            $changes = $entry['changes'] ?? [];
            foreach ($changes as $change) {
                $value = $change['value'] ?? [];
                $statuses = $value['statuses'] ?? [];
                foreach ($statuses as $status) {
                    $messageId = $status['id'] ?? ($status['message_id'] ?? null);
                    $statusName = $status['status'] ?? null;
                    $error = $status['errors'][0]['message'] ?? null;

                    if ($messageId && in_array($statusName, ['sent', 'delivered', 'read', 'failed'])) {
                        $newStatus = $statusName === 'sent' ? 'delivered' : $statusName;
                        UpdateCampaignRecipientStatusJob::dispatch($messageId, $newStatus, $error);
                    }
                }
            }
        }
    }

    private function extractWabaId(array $payload): ?int
    {
        $entry = $payload['entry'] ?? [];

        foreach ($entry as $entryData) {
            $changes = $entryData['changes'] ?? [];

            foreach ($changes as $change) {
                $value = $change['value'] ?? [];

                if (isset($value['metadata']['phone_number_id'])) {
                    $wabaRecord = WhatsappBusinessAccount::where('phone_number_id', $value['metadata']['phone_number_id'])->first();
                    if ($wabaRecord) {
                        return $wabaRecord->id;
                    }
                }

                if (isset($value['phone_number_id'])) {
                    $wabaId = WhatsappPhoneNumber::where('phone_number_id', $value['phone_number_id'])
                        ->first()?->whatsapp_business_account_id;

                    if ($wabaId) {
                        return $wabaId;
                    }
                }
            }
        }

        return null;
    }
}
