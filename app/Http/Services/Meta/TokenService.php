<?php

namespace App\Http\Services\Meta;

use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\Log;

class TokenService
{
    private GraphApiService $graphApi;
    private string $appId;
    private string $appSecret;
    private string $redirectUri;

    public function __construct(GraphApiService $graphApi)
    {
        $this->graphApi = $graphApi;
        $this->appId = config('services.meta.app_id', config('meta.app_id'));
        $this->appSecret = config('services.meta.app_secret', config('meta.app_secret'));
        $this->redirectUri = config('services.meta.redirect_uri', config('meta.redirect_uri'));
    }

    public function exchangeCodeForToken(string $code): array
    {
        $response = \Illuminate\Support\Facades\Http::get("{$this->graphApi->getBaseUrl()}/oauth/access_token", [
            'client_id' => $this->appId,
            'client_secret' => $this->appSecret,
            'redirect_uri' => $this->redirectUri,
            'code' => $code,
        ]);

        if ($response->failed()) {
            Log::error('Failed to exchange code for token', [
                'code' => $code,
                'response' => $response->json(),
            ]);
            
            return [
                'success' => false,
                'error' => $response->json('error', 'Failed to exchange code for token'),
            ];
        }

        $data = $response->json();

        Log::info('OAuth token exchanged successfully', [
            'expires_in' => $data['expires_in'] ?? null,
        ]);

        return [
            'success' => true,
            'access_token' => $data['access_token'] ?? '',
            'token_type' => $data['token_type'] ?? '',
            'expires_in' => $data['expires_in'] ?? 0,
        ];
    }

    public function encryptToken(string $token): string
    {
        return Crypt::encryptString($token);
    }

    public function decryptToken(string $encryptedToken): string
    {
        try {
            return Crypt::decryptString($encryptedToken);
        } catch (\Exception $e) {
            Log::error('Failed to decrypt token', ['error' => $e->getMessage()]);
            throw new \Exception('Invalid encrypted token');
        }
    }

    public function calculateTokenExpiry(int $expiresIn): \Carbon\Carbon
    {
        return now()->addSeconds($expiresIn);
    }

    public function isTokenValid(string $accessToken): bool
    {
        $debugResponse = $this->graphApi->debugToken($accessToken);
        
        if (!isset($debugResponse['data'])) {
            return false;
        }

        $data = $debugResponse['data'];
        
        return isset($data['is_valid']) && $data['is_valid'] === true;
    }
}