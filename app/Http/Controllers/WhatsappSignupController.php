<?php

namespace App\Http\Controllers;

use App\Http\Services\Meta\EmbeddedSignupService;
use App\Http\Services\Meta\WabaService;
use App\Http\Services\Meta\PhoneNumberService;
use App\Http\Services\Meta\TokenService;
use App\Http\Services\Meta\GraphApiService;
use App\Http\Services\Meta\ManualConnectionService;
use App\Models\WhatsappBusinessAccount;
use App\Models\WhatsappPhoneNumber;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class WhatsappSignupController extends Controller
{
    private EmbeddedSignupService $signupService;
    private WabaService $wabaService;
    private PhoneNumberService $phoneNumberService;
    private TokenService $tokenService;

    public function __construct()
    {
        $graphApi = new GraphApiService();
        $this->tokenService = new TokenService($graphApi);
        $this->wabaService = new WabaService($graphApi);
        $this->phoneNumberService = new PhoneNumberService($graphApi);
        $this->signupService = new EmbeddedSignupService(
            $graphApi,
            $this->tokenService,
            $this->wabaService,
            $this->phoneNumberService,
            new \App\Http\Services\Meta\WebhookService($graphApi)
        );
    }

    public function callback(Request $request)
    {
        $code = $request->get('code');
        $error = $request->get('error');

        if ($error) {
            Log::error('OAuth callback error', [
                'error' => $request->get('error_description', $error),
            ]);
            return response()->json([
                'success' => false,
                'error' => $request->get('error_description', $error),
            ], 400);
        }

        if (!$code) {
            return response()->json([
                'success' => false,
                'error' => 'Authorization code not provided',
            ], 400);
        }

        $userId = $request->user()?->id ?? 1;

        $result = $this->signupService->handleOAuthCallback($code, $userId);

        if (!$result['success']) {
            return response()->json($result, 400);
        }

        if (isset($result['requires_waba_creation'])) {
            return response()->json([
                'success' => true,
                'requires_waba_creation' => true,
                'business_id' => $result['business_id'],
                'business_name' => $result['business_name'],
            ]);
        }

        return response()->json($result);
    }

    public function createWaba(Request $request)
    {
        $request->validate([
            'business_id' => 'required|string',
            'waba_name' => 'required|string',
            'timezone_id' => 'optional|string',
            'currency' => 'optional|string',
        ]);

        $userId = $request->user()?->id ?? 1;

        $wabaResult = $this->signupService->createWabaForBusiness(
            $userId,
            $request->business_id,
            $request->business_name ?? 'Business',
            $request->access_token,
            $request->waba_name,
            [
                'timezone_id' => $request->timezone_id,
                'currency' => $request->currency,
            ]
        );

        return response()->json($wabaResult, $wabaResult['success'] ? 201 : 400);
    }

    public function getWabas(Request $request)
    {
        $userId = $request->user()?->id ?? 1;

        $wabas = $this->wabaService->getAllWabasForUser($userId);

        return response()->json([
            'success' => true,
            'wabas' => $wabas,
        ]);
    }

    public function getPhoneNumbers(Request $request, int $wabaId)
    {
        $waba = WhatsappBusinessAccount::find($wabaId);

        if (!$waba) {
            return response()->json([
                'success' => false,
                'error' => 'WABA not found',
            ], 404);
        }

        $decryptedToken = $this->tokenService->decryptToken($waba->access_token);

        $result = $this->phoneNumberService->getPhoneNumbers($waba->waba_id, $decryptedToken);

        if (!$result['success']) {
            return response()->json($result, 400);
        }

        foreach ($result['phone_numbers'] as &$phone) {
            $localRecord = WhatsappPhoneNumber::where('phone_number_id', $phone['id'])->first();
            if ($localRecord) {
                $phone['migration_status'] = $localRecord->migration_status;
            }
        }

        return response()->json([
            'success' => true,
            'phone_numbers' => $result['phone_numbers'],
        ]);
    }

    public function registerPhoneNumber(Request $request)
    {
        $request->validate([
            'waba_id' => 'required|integer',
            'phone_number_id' => 'required|string',
            'pin' => 'required|string|size:6',
        ]);

        $result = $this->signupService->registerPhoneNumber(
            $request->waba_id,
            $request->phone_number_id,
            $request->pin
        );

        return response()->json($result, $result['success'] ? 200 : 400);
    }

    public function getOnboardingUrl()
    {
        $url = $this->signupService->getOnboardingUrl();

        return response()->json([
            'success' => true,
            'url' => $url,
        ]);
    }

    public function manualConnect(Request $request)
    {
        $request->validate([
            'access_token' => 'required|string',
            'phone_number_id' => 'required|string',
            'business_id' => 'required|string',
            'waba_id' => 'required|string',
            'app_id' => 'nullable|string',
            'app_secret' => 'nullable|string',
            'display_phone_number' => 'nullable|string',
            'verified_name' => 'nullable|string',
        ]);

        $service = new ManualConnectionService();
        $userId = $request->user()->id;

        $result = $service->connect($request->all(), $userId);

        return response()->json($result, $result['success'] ? 201 : 400);
    }

    public function testManualConnection(Request $request)
    {
        $request->validate([
            'access_token' => 'required|string',
            'waba_id' => 'required|string',
        ]);

        $service = new ManualConnectionService();
        $result = $service->testCredentials($request->all());

        return response()->json($result);
    }
}