<?php

namespace App\Http\Services\Meta;

use App\Models\WhatsappBusinessAccount;
use Illuminate\Support\Facades\Log;

class WabaService
{
    private GraphApiService $graphApi;

    public function __construct(GraphApiService $graphApi)
    {
        $this->graphApi = $graphApi;
    }

    public function getBusinesses(string $accessToken): array
    {
        $response = $this->graphApi->get('me/businesses', $accessToken);

        if (isset($response['error'])) {
            Log::error('Failed to fetch businesses', ['error' => $response['error']]);
            return ['success' => false, 'error' => $response['error']];
        }

        return [
            'success' => true,
            'businesses' => $response['data'] ?? [],
        ];
    }

    public function getWhatsappBusinessAccounts(string $businessId, string $accessToken): array
    {
        $response = $this->graphApi->get("{$businessId}/owned_whatsapp_business_accounts", $accessToken);

        if (isset($response['error'])) {
            Log::error('Failed to fetch WABAs', [
                'business_id' => $businessId,
                'error' => $response['error'],
            ]);
            return ['success' => false, 'error' => $response['error']];
        }

        return [
            'success' => true,
            'wabas' => $response['data'] ?? [],
        ];
    }

    public function getWabaDetails(string $wabaId, string $accessToken): array
    {
        $response = $this->graphApi->get($wabaId, $accessToken, [
            'fields' => 'id,name,timezone_id,currency,vertical,status',
        ]);

        if (isset($response['error'])) {
            Log::error('Failed to fetch WABA details', [
                'waba_id' => $wabaId,
                'error' => $response['error'],
            ]);
            return ['success' => false, 'error' => $response['error']];
        }

        return [
            'success' => true,
            'waba' => $response,
        ];
    }

    public function createWaba(string $businessId, string $accessToken, array $data): array
    {
        $payload = [
            'name' => $data['name'],
            'timezone_id' => $data['timezone_id'] ?? 'Africa/Nairobi',
            'currency' => $data['currency'] ?? 'USD',
            'vertical' => $data['vertical'] ?? 'UNSPECIFIED',
        ];

        $response = $this->graphApi->post("{$businessId}/whatsapp_business_accounts", $accessToken, $payload);

        if (isset($response['error'])) {
            Log::error('Failed to create WABA', [
                'business_id' => $businessId,
                'error' => $response['error'],
            ]);
            return ['success' => false, 'error' => $response['error']];
        }

        Log::info('WABA created successfully', ['waba_id' => $response['id'] ?? null]);

        return [
            'success' => true,
            'waba' => $response,
        ];
    }

    public function syncWaba(WhatsappBusinessAccount $waba, string $accessToken): bool
    {
        $details = $this->getWabaDetails($waba->waba_id, $accessToken);

        if (!$details['success']) {
            Log::error('Failed to sync WABA details', [
                'waba_id' => $waba->waba_id,
                'error' => $details['error'] ?? 'Unknown error',
            ]);
            return false;
        }

        $wabaData = $details['waba'];

        $waba->update([
            'name' => $wabaData['name'] ?? $waba->name,
            'timezone_id' => $wabaData['timezone_id'] ?? $waba->timezone_id,
            'currency' => $wabaData['currency'] ?? $waba->currency,
        ]);

        Log::info('WABA synced successfully', ['waba_id' => $waba->waba_id]);

        return true;
    }

    public function getAllWabasForUser(int $userId): array
    {
        $wabas = WhatsappBusinessAccount::where('user_id', $userId)->get();

        return $wabas->map(function ($waba) {
            return [
                'id' => $waba->id,
                'waba_id' => $waba->waba_id,
                'name' => $waba->name,
                'timezone_id' => $waba->timezone_id,
                'currency' => $waba->currency,
                'is_token_expired' => $waba->isTokenExpired(),
                'connection_type' => $waba->connection_type,
                'phone_number_id' => $waba->phone_number_id,
                'webhook_url' => $waba->webhook_token ? $waba->getWebhookUrl() : null,
            ];
        })->toArray();
    }
}