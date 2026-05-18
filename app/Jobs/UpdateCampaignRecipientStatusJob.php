<?php

namespace App\Jobs;

use App\Models\CampaignRecipient;
use App\Models\Campaign;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Log;

class UpdateCampaignRecipientStatusJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $tries = 3;

    public function __construct(
        public string $messageId,
        public string $newStatus,
        public ?string $error = null
    ) {}

    public function handle(): void
    {
        $recipient = CampaignRecipient::where('message_id', $this->messageId)->first();
        if (!$recipient) {
            return;
        }

        $updateData = ['status' => $this->newStatus];

        match ($this->newStatus) {
            'delivered' => $updateData['delivered_at'] = now(),
            'read' => $updateData['read_at'] = now(),
            'failed' => $updateData['error'] = $this->error,
            default => null,
        };

        $recipient->update($updateData);

        $campaign = Campaign::find($recipient->campaign_id);
        if ($campaign) {
            match ($this->newStatus) {
                'delivered' => $campaign->increment('delivered_count'),
                'read' => $campaign->increment('read_count'),
                default => null,
            };
        }

        Log::info('Campaign recipient status updated via webhook', [
            'message_id' => $this->messageId,
            'status' => $this->newStatus,
            'recipient_id' => $recipient->id,
        ]);
    }
}
