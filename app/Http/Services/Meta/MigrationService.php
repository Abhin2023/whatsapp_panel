<?php

namespace App\Http\Services\Meta;

use App\Models\WhatsappMigration;
use App\Models\WhatsappPhoneNumber;
use Illuminate\Support\Facades\Log;

class MigrationService
{
    private GraphApiService $graphApi;

    public function __construct(GraphApiService $graphApi)
    {
        $this->graphApi = $graphApi;
    }

    public function initiateMigration(
        string $destinationWabaId,
        string $accessToken,
        int $userId,
        ?string $phoneNumberId = null
    ): array {
        $response = $this->graphApi->post("{$destinationWabaId}/migrations", $accessToken, [
            'migration_type' => 'phone_number',
            'phone_number_id' => $phoneNumberId,
        ]);

        if (isset($response['error'])) {
            Log::error('Failed to initiate migration', [
                'destination_waba_id' => $destinationWabaId,
                'error' => $response['error'],
            ]);
            return ['success' => false, 'error' => $response['error']];
        }

        $migration = WhatsappMigration::create([
            'user_id' => $userId,
            'destination_waba_id' => $destinationWabaId,
            'migration_intent_id' => $response['id'] ?? null,
            'phone_number_id' => $phoneNumberId,
            'status' => $response['status'] ?? 'INITIATED',
            'raw_payload' => $response,
        ]);

        Log::info('Migration initiated', [
            'migration_intent_id' => $migration->migration_intent_id,
            'status' => $migration->status,
        ]);

        return [
            'success' => true,
            'migration' => $migration,
        ];
    }

    public function getMigrationStatus(string $migrationIntentId, string $accessToken): array
    {
        $response = $this->graphApi->get($migrationIntentId, $accessToken, [
            'fields' => 'id,status,from_phone_number,to_phone_number,created_at,updated_at',
        ]);

        if (isset($response['error'])) {
            Log::error('Failed to get migration status', [
                'migration_intent_id' => $migrationIntentId,
                'error' => $response['error'],
            ]);
            return ['success' => false, 'error' => $response['error']];
        }

        return [
            'success' => true,
            'migration' => $response,
        ];
    }

    public function detectMigrationCapability(string $phoneNumberId, string $accessToken): ?string
    {
        $response = $this->graphApi->get($phoneNumberId, $accessToken, [
            'fields' => 'migration_status',
        ]);

        if (isset($response['error']) || !isset($response['migration_status'])) {
            return null;
        }

        return $response['migration_status'];
    }

    public function updateMigrationStatus(WhatsappMigration $migration, string $accessToken): bool
    {
        if (!$migration->migration_intent_id) {
            return false;
        }

        $statusResponse = $this->getMigrationStatus($migration->migration_intent_id, $accessToken);

        if (!$statusResponse['success']) {
            Log::error('Failed to update migration status', [
                'migration_intent_id' => $migration->migration_intent_id,
                'error' => $statusResponse['error'] ?? 'Unknown error',
            ]);
            return false;
        }

        $migrationData = $statusResponse['migration'];

        $migration->update([
            'status' => $migrationData['status'] ?? $migration->status,
            'source_waba_id' => $migrationData['from_waba_id'] ?? null,
        ]);

        if ($migrationData['status'] === 'COMPLETED') {
            $this->handleMigrationComplete($migration, $migrationData);
        }

        Log::info('Migration status updated', [
            'migration_intent_id' => $migration->migration_intent_id,
            'status' => $migration->status,
        ]);

        return true;
    }

    private function handleMigrationComplete(WhatsappMigration $migration, array $migrationData): void
    {
        if ($migration->phone_number_id) {
            $phoneNumber = WhatsappPhoneNumber::where('phone_number_id', $migration->phone_number_id)->first();

            if ($phoneNumber) {
                $phoneNumber->update([
                    'migration_status' => 'COMPLETED',
                    'whatsapp_business_account_id' => $migration->destination_waba_id,
                ]);
            }
        }

        Log::info('Migration completed', [
            'migration_intent_id' => $migration->migration_intent_id,
        ]);
    }

    public function getMigrationForUser(int $userId): array
    {
        $migrations = WhatsappMigration::where('user_id', $userId)
            ->orderBy('created_at', 'desc')
            ->get();

        return $migrations->map(function ($migration) {
            return [
                'id' => $migration->id,
                'migration_intent_id' => $migration->migration_intent_id,
                'status' => $migration->status,
                'phone_number_id' => $migration->phone_number_id,
                'created_at' => $migration->created_at,
            ];
        })->toArray();
    }

    public static function getSupportedPlatforms(): array
    {
        return ['Twilio', '360dialog', 'Gupshup', 'Interakt', 'Vonage'];
    }
}