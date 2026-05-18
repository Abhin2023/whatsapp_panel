<?php

namespace App\Http\Services\Meta;

use App\Models\WhatsappPhoneNumber;
use Illuminate\Support\Facades\Log;

class PhoneNumberService
{
    private GraphApiService $graphApi;

    public function __construct(GraphApiService $graphApi)
    {
        $this->graphApi = $graphApi;
    }

    public function getPhoneNumbers(string $wabaId, string $accessToken): array
    {
        $response = $this->graphApi->get("{$wabaId}/phone_numbers", $accessToken, [
            'fields' => 'id,display_phone_number,verified_name,quality_rating,code_verification_status,platform_type',
        ]);

        if (isset($response['error'])) {
            Log::error('Failed to fetch phone numbers', [
                'waba_id' => $wabaId,
                'error' => $response['error'],
            ]);
            return ['success' => false, 'error' => $response['error']];
        }

        return [
            'success' => true,
            'phone_numbers' => $response['data'] ?? [],
        ];
    }

    public function getPhoneNumberDetails(string $phoneNumberId, string $accessToken): array
    {
        $response = $this->graphApi->get($phoneNumberId, $accessToken, [
            'fields' => 'id,display_phone_number,verified_name,quality_rating,code_verification_status,platform_type,migration_status',
        ]);

        if (isset($response['error'])) {
            Log::error('Failed to fetch phone number details', [
                'phone_number_id' => $phoneNumberId,
                'error' => $response['error'],
            ]);
            return ['success' => false, 'error' => $response['error']];
        }

        return [
            'success' => true,
            'phone_number' => $response,
        ];
    }

    public function registerPhoneNumber(string $phoneNumberId, string $accessToken, string $pin): array
    {
        $response = $this->graphApi->post("{$phoneNumberId}/register", $accessToken, [
            'messaging_product' => 'whatsapp',
            'pin' => $pin,
        ]);

        if (isset($response['error'])) {
            Log::error('Failed to register phone number', [
                'phone_number_id' => $phoneNumberId,
                'error' => $response['error'],
            ]);
            return ['success' => false, 'error' => $response['error']];
        }

        Log::info('Phone number registered successfully', ['phone_number_id' => $phoneNumberId]);

        return [
            'success' => true,
            'registration' => $response,
        ];
    }

    public function deregisterPhoneNumber(string $phoneNumberId, string $accessToken): array
    {
        $response = $this->graphApi->delete("{$phoneNumberId}/register", $accessToken);

        if (isset($response['error'])) {
            Log::error('Failed to deregister phone number', [
                'phone_number_id' => $phoneNumberId,
                'error' => $response['error'],
            ]);
            return ['success' => false, 'error' => $response['error']];
        }

        Log::info('Phone number deregistered successfully', ['phone_number_id' => $phoneNumberId]);

        return [
            'success' => true,
        ];
    }

    public function syncPhoneNumbers(WhatsappPhoneNumber $phoneNumber, string $accessToken): bool
    {
        $details = $this->getPhoneNumberDetails($phoneNumber->phone_number_id, $accessToken);

        if (!$details['success']) {
            Log::error('Failed to sync phone number details', [
                'phone_number_id' => $phoneNumber->phone_number_id,
                'error' => $details['error'] ?? 'Unknown error',
            ]);
            return false;
        }

        $phoneData = $details['phone_number'];

        $phoneNumber->update([
            'display_phone_number' => $phoneData['display_phone_number'] ?? $phoneNumber->display_phone_number,
            'verified_name' => $phoneData['verified_name'] ?? $phoneNumber->verified_name,
            'quality_rating' => $phoneData['quality_rating'] ?? $phoneNumber->quality_rating,
            'code_verification_status' => $phoneData['code_verification_status'] ?? $phoneNumber->code_verification_status,
            'platform_type' => $phoneData['platform_type'] ?? $phoneNumber->platform_type,
            'migration_status' => $phoneData['migration_status'] ?? $phoneNumber->migration_status,
        ]);

        Log::info('Phone number synced successfully', ['phone_number_id' => $phoneNumber->phone_number_id]);

        return true;
    }

    public function syncAllPhoneNumbersForWaba(int $wabaId, string $accessToken): bool
    {
        $waba = \App\Models\WhatsappBusinessAccount::find($wabaId);
        
        if (!$waba) {
            Log::error('WABA not found', ['waba_id' => $wabaId]);
            return false;
        }

        $result = $this->getPhoneNumbers($waba->waba_id, $accessToken);

        if (!$result['success']) {
            return false;
        }

        foreach ($result['phone_numbers'] as $phoneData) {
            \App\Models\WhatsappPhoneNumber::updateOrCreate(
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

        Log::info('Phone numbers synced for WABA', ['waba_id' => $waba->waba_id]);

        return true;
    }
}