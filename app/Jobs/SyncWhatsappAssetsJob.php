<?php

namespace App\Jobs;

use App\Http\Services\Meta\GraphApiService;
use App\Http\Services\Meta\WabaService;
use App\Http\Services\Meta\PhoneNumberService;
use App\Http\Services\Meta\TokenService;
use App\Models\WhatsappBusinessAccount;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Log;

class SyncWhatsappAssetsJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $tries = 3;
    public int $backoff = 60;

    public function __construct(
        public int $wabaId
    ) {}

    public function handle(): void
    {
        $waba = WhatsappBusinessAccount::find($this->wabaId);

        if (!$waba) {
            Log::error('WABA not found for sync', ['waba_id' => $this->wabaId]);
            return;
        }

        $graphApi = new GraphApiService();
        $tokenService = new TokenService($graphApi);
        $wabaService = new WabaService($graphApi);
        $phoneNumberService = new PhoneNumberService($graphApi);

        $decryptedToken = $tokenService->decryptToken($waba->access_token);

        $wabaService->syncWaba($waba, $decryptedToken);

        $phoneNumberService->syncAllPhoneNumbersForWaba($waba->id, $decryptedToken);

        Log::info('WhatsApp assets synced', ['waba_id' => $waba->waba_id]);
    }

    public function failed(\Throwable $exception): void
    {
        Log::error('SyncWhatsappAssetsJob failed', [
            'waba_id' => $this->wabaId,
            'error' => $exception->getMessage(),
        ]);
    }
}