<?php

namespace App\Jobs;

use App\Http\Services\Meta\GraphApiService;
use App\Http\Services\Meta\WebhookService;
use App\Http\Services\Meta\TokenService;
use App\Models\WhatsappBusinessAccount;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Log;

class SubscribeWebhookJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $tries = 3;
    public int $backoff = 30;

    public function __construct(
        public int $wabaId
    ) {}

    public function handle(): void
    {
        $waba = WhatsappBusinessAccount::find($this->wabaId);

        if (!$waba) {
            Log::error('WABA not found for webhook subscription', ['waba_id' => $this->wabaId]);
            return;
        }

        $graphApi = new GraphApiService();
        $tokenService = new TokenService($graphApi);
        $webhookService = new WebhookService($graphApi);

        $decryptedToken = $tokenService->decryptToken($waba->access_token);

        $result = $webhookService->subscribeApp($waba->waba_id, $decryptedToken);

        if ($result['success']) {
            Log::info('Webhook subscribed successfully', ['waba_id' => $waba->waba_id]);
        } else {
            Log::error('Failed to subscribe webhook', [
                'waba_id' => $waba->waba_id,
                'error' => $result['error'] ?? 'Unknown error',
            ]);
        }
    }

    public function failed(\Throwable $exception): void
    {
        Log::error('SubscribeWebhookJob failed', [
            'waba_id' => $this->wabaId,
            'error' => $exception->getMessage(),
        ]);
    }
}