<?php

namespace App\Jobs;

use App\Http\Services\Meta\GraphApiService;
use App\Http\Services\Meta\MigrationService;
use App\Http\Services\Meta\TokenService;
use App\Models\WhatsappBusinessAccount;
use App\Models\WhatsappMigration;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Log;

class CheckMigrationStatusJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $tries = 5;
    public int $backoff = 120;

    public function __construct(
        public int $migrationId
    ) {}

    public function handle(): void
    {
        $migration = WhatsappMigration::find($this->migrationId);

        if (!$migration) {
            Log::error('Migration not found', ['migration_id' => $this->migrationId]);
            return;
        }

        $waba = WhatsappBusinessAccount::where('waba_id', $migration->destination_waba_id)->first();

        if (!$waba) {
            Log::error('WABA not found for migration', [
                'migration_id' => $this->migrationId,
                'destination_waba_id' => $migration->destination_waba_id,
            ]);
            return;
        }

        $graphApi = new GraphApiService();
        $tokenService = new TokenService($graphApi);
        $migrationService = new MigrationService($graphApi);

        $decryptedToken = $tokenService->decryptToken($waba->access_token);

        $migrationService->updateMigrationStatus($migration, $decryptedToken);

        if (in_array($migration->status, ['COMPLETED', 'REJECTED'])) {
            Log::info('Migration finalized', [
                'migration_id' => $migration->id,
                'status' => $migration->status,
            ]);
            return;
        }

        self::dispatch($this->migrationId)->delay(now()->addMinutes(5));
    }

    public function failed(\Throwable $exception): void
    {
        Log::error('CheckMigrationStatusJob failed', [
            'migration_id' => $this->migrationId,
            'error' => $exception->getMessage(),
        ]);
    }
}