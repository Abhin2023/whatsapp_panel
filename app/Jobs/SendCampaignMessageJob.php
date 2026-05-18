<?php

namespace App\Jobs;

use App\Models\Campaign;
use App\Models\CampaignRecipient;
use App\Http\Services\Meta\GraphApiService;
use App\Http\Services\Meta\TokenService;
use App\Http\Services\Meta\MessagingService;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;

class SendCampaignMessageJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $tries = 3;
    public int $backoff = 10;
    public int $rateLimitPerSecond = 50;

    public function __construct(public int $campaignId, public int $recipientId) {}

    public function handle(): void
    {
        $recipient = CampaignRecipient::find($this->recipientId);
        if (!$recipient || $recipient->status !== 'pending') {
            return;
        }

        $campaign = Cache::remember("campaign:{$this->campaignId}", 300, function () {
            return Campaign::with('template')->find($this->campaignId);
        });

        if (!$campaign) {
            return;
        }

        if (Campaign::where('id', $campaign->id)->value('status') === 'paused') {
            $this->release(30);
            return;
        }

        $rateKey = "campaign_rate:{$campaign->whatsapp_business_account_id}:" . now()->timestamp;
        $attempts = (int) Cache::increment($rateKey);
        Cache::expire($rateKey, 2);

        if ($attempts > $this->rateLimitPerSecond) {
            $this->release(1);
            return;
        }

        $graphApi = new GraphApiService();
        $tokenService = new TokenService($graphApi);
        $messagingService = new MessagingService($graphApi, $tokenService);

        $to = $recipient->phone;
        $variables = $recipient->variables ?? [];

        try {
            if ($campaign->template_id && $campaign->template) {
                $components = $this->buildTemplateComponents($campaign->template, $variables);
                $result = $messagingService->sendTemplateMessage(
                    $campaign->whatsapp_business_account_id,
                    $to,
                    $campaign->template->name,
                    $components
                );
            } else {
                $body = $campaign->message_body;
                foreach ($variables as $key => $value) {
                    $body = str_replace(['{{' . $key . '}}', '{{' . $key . '|}}'], $value, $body);
                }
                $result = $messagingService->sendMessage(
                    $campaign->whatsapp_business_account_id,
                    $to,
                    $body
                );
            }

            if ($result['success'] ?? false) {
                $messageId = $result['message_id'] ?? $result['messages'][0]['id'] ?? null;
                $recipient->update([
                    'status' => 'sent',
                    'message_id' => $messageId,
                    'sent_at' => now(),
                ]);
                $campaign->increment('sent_count');
            } else {
                $recipient->update([
                    'status' => 'failed',
                    'error' => $result['error']['message'] ?? $result['error'] ?? 'Unknown error',
                ]);
                $campaign->increment('failed_count');
            }
        } catch (\Exception $e) {
            Log::error('Campaign message send failed (will retry)', [
                'recipient_id' => $this->recipientId,
                'campaign_id' => $this->campaignId,
                'attempt' => $this->attempts(),
                'error' => $e->getMessage(),
            ]);
            throw $e;
        }
    }

    public function failed(\Throwable $exception): void
    {
        $recipient = CampaignRecipient::find($this->recipientId);
        if ($recipient && $recipient->status === 'pending') {
            $recipient->update([
                'status' => 'failed',
                'error' => $exception->getMessage(),
            ]);
        }

        $campaign = Campaign::find($this->campaignId);
        if ($campaign) {
            $campaign->increment('failed_count');
        }

        Log::error('SendCampaignMessageJob failed permanently', [
            'campaign_id' => $this->campaignId,
            'recipient_id' => $this->recipientId,
            'error' => $exception->getMessage(),
        ]);
    }

    private function buildTemplateComponents($template, array $variables): array
    {
        $components = $template->components ?? [];
        $bodyComponents = [];

        foreach ($components as $comp) {
            if (($comp['type'] ?? '') === 'BODY') {
                $params = [];
                if (!empty($variables)) {
                    $varValues = array_values($variables);
                    foreach ($varValues as $val) {
                        $params[] = ['type' => 'text', 'text' => $val];
                    }
                }
                $bodyComponents[] = [
                    'type' => 'BODY',
                    'parameters' => $params,
                ];
            } elseif (($comp['type'] ?? '') === 'HEADER') {
                $headerComp = $comp;
                if (($headerComp['format'] ?? '') === 'IMAGE' || ($headerComp['format'] ?? '') === 'DOCUMENT') {
                    $bodyComponents[] = [
                        'type' => 'HEADER',
                        'parameters' => [
                            ['type' => $headerComp['format'] === 'IMAGE' ? 'image' : 'document', $headerComp['format'] === 'IMAGE' ? 'image' : 'document' => ['link' => $variables['media_url'] ?? '']],
                        ],
                    ];
                }
            }
        }

        return $bodyComponents;
    }
}
