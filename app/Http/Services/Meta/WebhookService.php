<?php

namespace App\Http\Services\Meta;

use App\Models\WhatsappBusinessAccount;
use App\Models\WhatsappWebhookLog;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class WebhookService
{
    private GraphApiService $graphApi;
    private string $verifyToken;
    private string $webhookUrl;

    public function __construct(GraphApiService $graphApi)
    {
        $this->graphApi = $graphApi;
        $this->verifyToken = config('services.meta.verify_token', config('meta.verify_token'));
        $this->webhookUrl = config('services.meta.webhook_url', config('app.url')) . '/whatsapp/webhook';
    }

    public function verifyWebhook(array $params): bool
    {
        if (isset($params['hub_mode']) && $params['hub_mode'] === 'subscribe') {
            return $params['hub_verify_token'] === $this->verifyToken;
        }

        return false;
    }

    public function handleVerification(array $params): string
    {
        $mode = $params['hub_mode'] ?? '';
        $token = $params['hub_verify_token'] ?? '';
        $challenge = $params['hub_challenge'] ?? '';

        if ($mode === 'subscribe' && $token === $this->verifyToken) {
            Log::info('Webhook verified successfully');
            return $challenge;
        }

        Log::warning('Webhook verification failed', [
            'mode' => $mode,
            'token_match' => $token === $this->verifyToken,
        ]);

        return response()->json(['error' => 'Verification failed'], 403);
    }

    public function processWebhook(array $payload, ?int $wabaId = null): array
    {
        $entry = $payload['entry'] ?? [];
        $events = [];

        foreach ($entry as $entryData) {
            $changes = $entryData['changes'] ?? [];

            foreach ($changes as $change) {
                $value = $change['value'] ?? [];
                $eventType = $this->determineEventType($value);

                $webhookLog = WhatsappWebhookLog::create([
                    'whatsapp_business_account_id' => $wabaId,
                    'event_type' => $eventType,
                    'payload' => $value,
                    'processed' => false,
                ]);

                $events[] = [
                    'log_id' => $webhookLog->id,
                    'event_type' => $eventType,
                    'value' => $value,
                ];
            }
        }

        Log::info('Webhook processed', [
            'event_count' => count($events),
            'waba_id' => $wabaId,
        ]);

        return [
            'success' => true,
            'events' => $events,
        ];
    }

    private function determineEventType(array $value): string
    {
        if (isset($value['messages'])) {
            return 'messages';
        }
        if (isset($value['statuses'])) {
            return 'statuses';
        }
        if (isset($value['update'])) {
            if ($value['update']['product'] === 'WHATSAPP_BUSINESS_ACCOUNT') {
                return 'waba_update';
            }
            if ($value['update']['product'] === 'PHONE_NUMBER') {
                return 'phone_number_update';
            }
            if ($value['update']['product'] === 'PHONE_NUMBER_QUALITY') {
                return 'quality_update';
            }
            if ($value['update']['field'] === 'message_templates') {
                return 'template_update';
            }
        }
        if (isset($value['migration_started'])) {
            return 'migration_started';
        }
        if (isset($value['migration_completed'])) {
            return 'migration_completed';
        }

        return 'unknown';
    }

    public function subscribeApp(string $wabaId, string $accessToken, ?string $webhookUrl = null): array
    {
        if (!$webhookUrl) {
            $wabaRecord = \App\Models\WhatsappBusinessAccount::where('waba_id', $wabaId)->first();
            if ($wabaRecord && $wabaRecord->webhook_token) {
                $webhookUrl = $wabaRecord->getWebhookUrl();
            } else {
                $webhookUrl = config('app.url') . '/api/whatsapp/webhook';
            }
        }

        $response = $this->graphApi->post("{$wabaId}/subscribed_apps", $accessToken, [
            'webhooks_url' => $webhookUrl,
            'webhooks_fields' => 'messages,messaging_statuses,phone_number_id_verification_updates,content_templates_updates,phone_number_quality_updates',
        ]);

        if (isset($response['error'])) {
            Log::error('Failed to subscribe app to WABA', [
                'waba_id' => $wabaId,
                'error' => $response['error'],
            ]);
            return ['success' => false, 'error' => $response['error']];
        }

        Log::info('App subscribed to WABA', ['waba_id' => $wabaId]);

        return [
            'success' => true,
            'subscription' => $response,
        ];
    }

    public function unsubscribeApp(string $wabaId, string $accessToken): array
    {
        $response = $this->graphApi->delete("{$wabaId}/subscribed_apps", $accessToken);

        if (isset($response['error'])) {
            Log::error('Failed to unsubscribe app from WABA', [
                'waba_id' => $wabaId,
                'error' => $response['error'],
            ]);
            return ['success' => false, 'error' => $response['error']];
        }

        Log::info('App unsubscribed from WABA', ['waba_id' => $wabaId]);

        return [
            'success' => true,
        ];
    }

    public function getSubscribedApps(string $wabaId, string $accessToken): array
    {
        $response = $this->graphApi->get("{$wabaId}/subscribed_apps", $accessToken);

        if (isset($response['error'])) {
            Log::error('Failed to get subscribed apps', [
                'waba_id' => $wabaId,
                'error' => $response['error'],
            ]);
            return ['success' => false, 'error' => $response['error']];
        }

        return [
            'success' => true,
            'apps' => $response['data'] ?? [],
        ];
    }

    public function verifySignature(string $payload, string $signature): bool
    {
        $secret = config('services.meta.app_secret', config('meta.app_secret'));
        $expectedSignature = 'sha256=' . hash_hmac('sha256', $payload, $secret);

        return hash_equals($expectedSignature, $signature);
    }

    public function logEvent(array $payload, int $wabaId, string $eventType): void
    {
        try {
            WhatsappWebhookLog::create([
                'whatsapp_business_account_id' => $wabaId,
                'event_type' => $eventType,
                'payload' => $payload,
                'processed' => false,
            ]);
        } catch (\Exception $e) {
            Log::error('Failed to log webhook event', [
                'error' => $e->getMessage(),
                'waba_id' => $wabaId,
            ]);
        }
    }

    public function markAsProcessed(int $logId): void
    {
        try {
            $log = WhatsappWebhookLog::find($logId);
            if ($log) {
                $log->update(['processed' => true]);
            }
        } catch (\Exception $e) {
            Log::error('Failed to mark webhook as processed', [
                'error' => $e->getMessage(),
                'log_id' => $logId,
            ]);
        }
    }
}