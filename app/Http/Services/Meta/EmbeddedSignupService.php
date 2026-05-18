<?php

namespace App\Http\Services\Meta;

use App\Jobs\RegisterPhoneNumberJob;
use App\Jobs\SubscribeWebhookJob;
use App\Jobs\SyncWhatsappAssetsJob;
use App\Models\WhatsappBusinessAccount;
use App\Models\WhatsappPhoneNumber;
use Illuminate\Support\Facades\Log;

class EmbeddedSignupService
{
    private GraphApiService $graphApi;
    private TokenService $tokenService;
    private WabaService $wabaService;
    private PhoneNumberService $phoneNumberService;
    private WebhookService $webhookService;

    public function __construct(
        GraphApiService $graphApi,
        TokenService $tokenService,
        WabaService $wabaService,
        PhoneNumberService $phoneNumberService,
        WebhookService $webhookService
    ) {
        $this->graphApi = $graphApi;
        $this->tokenService = $tokenService;
        $this->wabaService = $wabaService;
        $this->phoneNumberService = $phoneNumberService;
        $this->webhookService = $webhookService;
    }

    public function handleOAuthCallback(string $code, int $userId): array
    {
        Log::info('Processing Embedded Signup OAuth callback', ['user_id' => $userId]);

        $tokenResult = $this->tokenService->exchangeCodeForToken($code);

        if (!$tokenResult['success']) {
            Log::error('Failed to exchange OAuth code for token', [
                'user_id' => $userId,
                'error' => $tokenResult['error'] ?? 'Unknown error',
            ]);
            return [
                'success' => false,
                'error' => $tokenResult['error'] ?? 'Failed to exchange code for token',
            ];
        }

        $accessToken = $tokenResult['access_token'];
        $encryptedToken = $this->tokenService->encryptToken($accessToken);
        $tokenExpiry = $this->tokenService->calculateTokenExpiry($tokenResult['expires_in']);

        $businessesResult = $this->wabaService->getBusinesses($accessToken);

        if (!$businessesResult['success'] || empty($businessesResult['businesses'])) {
            Log::error('No businesses found for user', ['user_id' => $userId]);
            return [
                'success' => false,
                'error' => 'No businesses found. Please create a Business Manager in Meta Business Manager.',
            ];
        }

        $business = $businessesResult['businesses'][0];
        $businessId = $business['id'];

        $wabasResult = $this->wabaService->getWhatsappBusinessAccounts($businessId, $accessToken);

        if (!$wabasResult['success'] || empty($wabasResult['wabas'])) {
            Log::info('No WABAs found, proceeding with signup', ['user_id' => $userId]);
            return [
                'success' => true,
                'requires_waba_creation' => true,
                'business_id' => $businessId,
                'business_name' => $business['name'] ?? 'Unknown',
                'access_token' => $encryptedToken,
                'token_expires_at' => $tokenExpiry,
            ];
        }

        $waba = $wabasResult['wabas'][0];
        $wabaId = $waba['id'];

        $wabaDetails = $this->wabaService->getWabaDetails($wabaId, $accessToken);

        if (!$wabaDetails['success']) {
            return [
                'success' => false,
                'error' => 'Failed to fetch WABA details',
            ];
        }

        $wabaData = $wabaDetails['waba'];

        $wabaRecord = $this->storeWaba($userId, $businessId, $wabaId, $wabaData, $encryptedToken, $tokenExpiry);

        $this->syncPhoneNumbers($wabaRecord, $accessToken);

        $this->webhookService->subscribeApp($wabaId, $accessToken, $wabaRecord->getWebhookUrl());

        Log::info('Embedded Signup completed successfully', [
            'user_id' => $userId,
            'waba_id' => $wabaId,
        ]);

        return [
            'success' => true,
            'waba' => [
                'id' => $wabaRecord->id,
                'waba_id' => $wabaRecord->waba_id,
                'name' => $wabaRecord->name,
            ],
        ];
    }

    public function createWabaForBusiness(
        int $userId,
        string $businessId,
        string $businessName,
        string $accessToken,
        string $wabaName,
        array $wabaData
    ): array {
        $createResult = $this->wabaService->createWaba($businessId, $accessToken, [
            'name' => $wabaName,
            'timezone_id' => $wabaData['timezone_id'] ?? 'Africa/Nairobi',
            'currency' => $wabaData['currency'] ?? 'USD',
            'vertical' => $wabaData['vertical'] ?? 'UNSPECIFIED',
        ]);

        if (!$createResult['success']) {
            Log::error('Failed to create WABA', [
                'business_id' => $businessId,
                'error' => $createResult['error'] ?? 'Unknown error',
            ]);
            return [
                'success' => false,
                'error' => $createResult['error'] ?? 'Failed to create WABA',
            ];
        }

        $wabaId = $createResult['waba']['id'];

        $encryptedToken = $this->tokenService->encryptToken($accessToken);
        $tokenExpiry = now()->addHours(24);

        $wabaDetails = $this->wabaService->getWabaDetails($wabaId, $accessToken);

        if (!$wabaDetails['success']) {
            return [
                'success' => false,
                'error' => 'Failed to fetch newly created WABA details',
            ];
        }

        $wabaRecord = $this->storeWaba($userId, $businessId, $wabaId, $wabaDetails['waba'], $encryptedToken, $tokenExpiry);

        $this->webhookService->subscribeApp($wabaId, $accessToken, $wabaRecord->getWebhookUrl());

        SyncWhatsappAssetsJob::dispatch($wabaRecord->id);

        Log::info('WABA created and subscribed', [
            'user_id' => $userId,
            'waba_id' => $wabaId,
        ]);

        return [
            'success' => true,
            'waba' => [
                'id' => $wabaRecord->id,
                'waba_id' => $wabaRecord->waba_id,
                'name' => $wabaRecord->name,
            ],
        ];
    }

    private function storeWaba(
        int $userId,
        string $businessId,
        string $wabaId,
        array $wabaData,
        string $encryptedToken,
        $tokenExpiry
    ): WhatsappBusinessAccount {
        $waba = WhatsappBusinessAccount::updateOrCreate(
            ['waba_id' => $wabaId],
            [
                'user_id' => $userId,
                'business_id' => $businessId,
                'name' => $wabaData['name'] ?? 'WhatsApp Business',
                'timezone_id' => $wabaData['timezone_id'] ?? null,
                'currency' => $wabaData['currency'] ?? 'USD',
                'access_token' => $encryptedToken,
                'token_expires_at' => $tokenExpiry,
                'webhook_token' => WhatsappBusinessAccount::generateWebhookToken(),
                'connection_type' => 'embedded',
            ]
        );

        Log::info('WABA stored', ['waba_id' => $waba->waba_id]);

        return $waba;
    }

    private function syncPhoneNumbers(WhatsappBusinessAccount $waba, string $accessToken): void
    {
        $encryptedToken = $waba->access_token;
        $decryptedToken = $this->tokenService->decryptToken($encryptedToken);

        $phoneResult = $this->phoneNumberService->getPhoneNumbers($waba->waba_id, $decryptedToken);

        if (!$phoneResult['success']) {
            Log::error('Failed to fetch phone numbers', [
                'waba_id' => $waba->waba_id,
            ]);
            return;
        }

        foreach ($phoneResult['phone_numbers'] as $phoneData) {
            WhatsappPhoneNumber::updateOrCreate(
                ['phone_number_id' => $phoneData['id']],
                [
                    'whatsapp_business_account_id' => $waba->id,
                    'display_phone_number' => $phoneData['display_phone_number'],
                    'verified_name' => $phoneData['verified_name'] ?? null,
                    'quality_rating' => $phoneData['quality_rating'] ?? null,
                    'code_verification_status' => $phoneData['code_verification_status'] ?? null,
                    'platform_type' => $phoneData['platform_type'] ?? null,
                    'migration_status' => $phoneData['migration_status'] ?? null,
                ]
            );
        }

        Log::info('Phone numbers synced', [
            'waba_id' => $waba->waba_id,
            'count' => count($phoneResult['phone_numbers']),
        ]);
    }

    public function registerPhoneNumber(int $wabaId, string $phoneNumberId, string $pin): array
    {
        $waba = WhatsappBusinessAccount::find($wabaId);

        if (!$waba) {
            return ['success' => false, 'error' => 'WABA not found'];
        }

        $decryptedToken = $this->tokenService->decryptToken($waba->access_token);

        $result = $this->phoneNumberService->registerPhoneNumber($phoneNumberId, $decryptedToken, $pin);

        if (!$result['success']) {
            return $result;
        }

        RegisterPhoneNumberJob::dispatch($wabaId, $phoneNumberId)->delay(now()->addSeconds(5));

        return ['success' => true];
    }

    public function getOnboardingUrl(): string
    {
        $appId = config('services.meta.app_id', config('meta.app_id'));
        $redirectUri = config('services.meta.redirect_uri', config('meta.redirect_uri'));
        $configId = config('services.meta.embedded_signup_config_id', config('meta.embedded_signup_config_id'));

        $params = http_build_query([
            'client_id' => $appId,
            'redirect_uri' => $redirectUri,
            'config_id' => $configId,
            'response_type' => 'code',
            'extras' => json_encode([
                'setup' => [
                    'assets' => [
                        ['type' => 'whatsapp_business_account'],
                    ],
                ],
            ]),
        ]);

        return "https://www.facebook.com/v18.0/dialog/oauth?{$params}";
    }
}