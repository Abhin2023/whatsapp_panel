<?php

namespace App\Http\Services\Meta;

use App\Models\WhatsappBusinessAccount;
use App\Models\WhatsappPhoneNumber;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\Log;
use App\Jobs\SyncWhatsappAssetsJob;

class ManualConnectionService
{
    private GraphApiService $graphApi;
    private TokenService $tokenService;

    public function __construct()
    {
        $this->graphApi = new GraphApiService();
        $this->tokenService = new TokenService($this->graphApi);
    }

    public function connect(array $data, int $userId): array
    {
        $accessToken = $data['access_token'];
        $phoneNumberId = $data['phone_number_id'];
        $businessId = $data['business_id'];
        $wabaId = $data['waba_id'];
        $appId = $data['app_id'] ?? null;
        $appSecret = $data['app_secret'] ?? null;

        $validation = $this->validateCredentials($accessToken, $wabaId);
        if (!$validation['success']) {
            return $validation;
        }

        $wabaName = $validation['waba_name'];

        $encryptedToken = $this->tokenService->encryptToken($accessToken);
        $tokenExpiry = $this->tokenService->calculateTokenExpiry(
            $validation['expires_in'] ?? 86400
        );

        $webhookToken = WhatsappBusinessAccount::generateWebhookToken();

        try {
            $waba = WhatsappBusinessAccount::create([
                'user_id' => $userId,
                'business_id' => $businessId,
                'waba_id' => $wabaId,
                'phone_number_id' => $phoneNumberId,
                'app_id' => $appId,
                'app_secret' => $appSecret ? Crypt::encryptString($appSecret) : null,
                'webhook_token' => $webhookToken,
                'connection_type' => 'manual',
                'name' => $wabaName,
                'access_token' => $encryptedToken,
                'token_expires_at' => $tokenExpiry,
            ]);

            WhatsappPhoneNumber::updateOrCreate(
                ['phone_number_id' => $phoneNumberId],
                [
                    'whatsapp_business_account_id' => $waba->id,
                    'display_phone_number' => $data['display_phone_number'] ?? '',
                    'verified_name' => $data['verified_name'] ?? $wabaName,
                ]
            );

            try {
                $webhookService = new WebhookService($this->graphApi);
                $webhookService->subscribeApp($wabaId, $accessToken, $waba->getWebhookUrl());
            } catch (\Exception $e) {
                Log::warning('Failed to subscribe webhook for manual connection', [
                    'error' => $e->getMessage(),
                    'waba_id' => $wabaId,
                ]);
            }

            SyncWhatsappAssetsJob::dispatch($waba->id);

            Log::info('Manual WhatsApp connection created', [
                'user_id' => $userId,
                'waba_id' => $wabaId,
            ]);

            return [
                'success' => true,
                'waba' => [
                    'id' => $waba->id,
                    'waba_id' => $waba->waba_id,
                    'name' => $waba->name,
                    'phone_number_id' => $waba->phone_number_id,
                    'webhook_url' => $waba->getWebhookUrl(),
                    'connection_type' => 'manual',
                ],
            ];
        } catch (\Exception $e) {
            Log::error('Failed to create manual connection', [
                'error' => $e->getMessage(),
            ]);
            return ['success' => false, 'error' => 'Failed to save connection: ' . $e->getMessage()];
        }
    }

    public function validateCredentials(string $accessToken, string $wabaId): array
    {
        try {
            try {
                $debugResult = $this->graphApi->debugToken($accessToken);
                if (isset($debugResult['error'])) {
                    Log::warning('Token debug skipped', ['error' => $debugResult['error']]);
                    $debugResult = ['data' => []];
                }
            } catch (\Exception $e) {
                Log::warning('Token debug unavailable', ['error' => $e->getMessage()]);
                $debugResult = ['data' => []];
            }

            $wabaResult = $this->graphApi->get($wabaId, $accessToken);
            if (isset($wabaResult['error'])) {
                return ['success' => false, 'error' => 'Cannot access WABA: ' . ($wabaResult['error']['message'] ?? 'Unknown error')];
            }

            $data = $debugResult['data'] ?? [];
            $expiresIn = $data['expires_at'] ?? null;
            if ($expiresIn) {
                $expiresIn = max(0, $expiresIn - time());
            }

            return [
                'success' => true,
                'waba_name' => $wabaResult['name'] ?? 'WhatsApp Business',
                'expires_in' => $expiresIn,
            ];
        } catch (\Exception $e) {
            return ['success' => false, 'error' => 'Validation failed: ' . $e->getMessage()];
        }
    }

    public function testCredentials(array $data): array
    {
        return $this->validateCredentials($data['access_token'], $data['waba_id']);
    }
}
