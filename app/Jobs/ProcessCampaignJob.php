<?php

namespace App\Jobs;

use App\Models\Campaign;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;

class ProcessCampaignJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $tries = 3;
    public int $timeout = 120;
    public int $batchSize = 50;

    public function __construct(
        public int $campaignId,
        public ?int $lastProcessedId = null,
    ) {}

    public function handle(): void
    {
        $campaign = Campaign::find($this->campaignId);
        if (!$campaign || $campaign->status !== 'running') {
            return;
        }

        $query = $campaign->recipients()
            ->where('status', 'pending')
            ->orderBy('id');

        if ($this->lastProcessedId) {
            $query->where('id', '>', $this->lastProcessedId);
        }

        $batch = $query->take($this->batchSize)->get();

        if ($batch->isEmpty()) {
            Cache::forget("campaign_cursor:{$this->campaignId}");
            $campaign->update([
                'status' => 'completed',
                'completed_at' => now(),
            ]);
            return;
        }

        foreach ($batch as $i => $recipient) {
            $delay = $i * $campaign->interval_seconds;
            SendCampaignMessageJob::dispatch($this->campaignId, $recipient->id)
                ->delay(now()->addSeconds($delay));
        }

        $newCursor = $batch->last()->id;
        Cache::set("campaign_cursor:{$this->campaignId}", $newCursor, now()->addDays(30));

        $remaining = $campaign->recipients()
            ->where('status', 'pending')
            ->where('id', '>', $newCursor)
            ->count();

        if ($remaining > 0) {
            ProcessCampaignJob::dispatch($this->campaignId, $newCursor)
                ->delay(now()->addSeconds($batch->count() * $campaign->interval_seconds));
        } else {
            $campaign->update([
                'status' => 'completed',
                'completed_at' => now(),
            ]);
        }
    }

    public function failed(\Throwable $exception): void
    {
        Log::error('ProcessCampaignJob failed permanently', [
            'campaign_id' => $this->campaignId,
            'last_cursor' => $this->lastProcessedId,
            'error' => $exception->getMessage(),
        ]);
        $campaign = Campaign::find($this->campaignId);
        if ($campaign && $campaign->status === 'running') {
            $campaign->update(['status' => 'failed']);
        }
    }
}
