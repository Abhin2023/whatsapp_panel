<?php

namespace App\Jobs;

use App\Http\Services\Meta\GraphApiService;
use App\Http\Services\Meta\PhoneNumberService;
use App\Http\Services\Meta\TokenService;
use App\Models\WhatsappBusinessAccount;
use App\Models\WhatsappPhoneNumber;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Log;

class RegisterPhoneNumberJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $tries = 3;
    public int $backoff = 30;

    public function __construct(
        public int $wabaId,
        public string $phoneNumberId
    ) {}

    public function handle(): void
    {
        $waba = WhatsappBusinessAccount::find($this->wabaId);

        if (!$waba) {
            Log::error('WABA not found for phone registration', ['waba_id' => $this->wabaId]);
            return;
        }

        $graphApi = new GraphApiService();
        $tokenService = new TokenService($graphApi);
        $phoneNumberService = new PhoneNumberService($graphApi);

        $decryptedToken = $tokenService->decryptToken($waba->access_token);

        $phoneNumber = WhatsappPhoneNumber::where('phone_number_id', $this->phoneNumberId)->first();

        if (!$phoneNumber) {
            $details = $phoneNumberService->getPhoneNumberDetails($this->phoneNumberId, $decryptedToken);

            if (!$details['success']) {
                Log::error('Phone number not found', ['phone_number_id' => $this->phoneNumberId]);
                return;
            }

            $phoneData = $details['phone_number'];

            $phoneNumber = WhatsappPhoneNumber::create([
                'whatsapp_business_account_id' => $waba->id,
                'phone_number_id' => $this->phoneNumberId,
                'display_phone_number' => $phoneData['display_phone_number'],
                'verified_name' => $phoneData['verified_name'] ?? null,
                'quality_rating' => $phoneData['quality_rating'] ?? null,
                'code_verification_status' => $phoneData['code_verification_status'] ?? null,
                'platform_type' => $phoneData['platform_type'] ?? null,
            ]);
        }

        $phoneNumberService->syncPhoneNumbers($phoneNumber, $decryptedToken);

        Log::info('Phone number synced/registered', ['phone_number_id' => $this->phoneNumberId]);
    }

    public function failed(\Throwable $exception): void
    {
        Log::error('RegisterPhoneNumberJob failed', [
            'waba_id' => $this->wabaId,
            'phone_number_id' => $this->phoneNumberId,
            'error' => $exception->getMessage(),
        ]);
    }
}