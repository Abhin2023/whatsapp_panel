<?php

namespace App\Http\Services\Meta;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class GraphApiService
{
    private string $appId;
    private string $appSecret;
    private string $graphVersion;
    private string $baseUrl;

    public function __construct()
    {
        $this->appId = config('services.meta.app_id', config('meta.app_id'));
        $this->appSecret = config('services.meta.app_secret', config('meta.app_secret'));
        $this->graphVersion = config('services.meta.graph_version', config('meta.graph_version', 'v23.0'));
        $this->baseUrl = "https://graph.facebook.com/{$this->graphVersion}";
    }

    public function get(string $endpoint, string $accessToken, array $params = []): array
    {
        $params['access_token'] = $accessToken;

        $response = Http::get("{$this->baseUrl}/{$endpoint}", $params);

        if ($response->failed()) {
            Log::error('Graph API GET request failed', [
                'endpoint' => $endpoint,
                'params' => $params,
                'response' => $response->json(),
            ]);
            
            return $this->handleError($response);
        }

        return $response->json();
    }

    public function post(string $endpoint, string $accessToken, array $data = []): array
    {
        $data['access_token'] = $accessToken;

        $response = Http::post("{$this->baseUrl}/{$endpoint}", $data);

        if ($response->failed()) {
            Log::error('Graph API POST request failed', [
                'endpoint' => $endpoint,
                'data' => $data,
                'response' => $response->json(),
            ]);
            
            return $this->handleError($response);
        }

        return $response->json();
    }

    public function delete(string $endpoint, string $accessToken, array $params = []): array
    {
        $params['access_token'] = $accessToken;

        $response = Http::delete("{$this->baseUrl}/{$endpoint}", $params);

        if ($response->failed()) {
            Log::error('Graph API DELETE request failed', [
                'endpoint' => $endpoint,
                'params' => $params,
                'response' => $response->json(),
            ]);
            
            return $this->handleError($response);
        }

        return $response->json();
    }

    public function getAppAccessToken(): string
    {
        if (empty($this->appId) || empty($this->appSecret)) {
            throw new \Exception('META_APP_ID and META_APP_SECRET must be configured in .env');
        }

        $response = Http::get("{$this->baseUrl}/oauth/access_token", [
            'client_id' => $this->appId,
            'client_secret' => $this->appSecret,
            'grant_type' => 'client_credentials',
        ]);

        if ($response->failed()) {
            Log::error('Failed to get app access token', [
                'response' => $response->json(),
            ]);
            
            throw new \Exception('Failed to get app access token: ' . $response->body());
        }

        $data = $response->json();
        
        return $data['access_token'] ?? '';
    }

    public function debugToken(string $accessToken): array
    {
        $response = Http::get("{$this->baseUrl}/debug_token", [
            'access_token' => $this->getAppAccessToken(),
            'input_token' => $accessToken,
        ]);

        if ($response->failed()) {
            Log::error('Failed to debug token', [
                'response' => $response->json(),
            ]);
            
            return $this->handleError($response);
        }

        return $response->json();
    }

    private function handleError($response): array
    {
        $error = $response->json('error', []);
        $errorData = $error['error_data'] ?? [];
        
        return [
            'success' => false,
            'error' => [
                'message' => $error['error_user_msg'] ?? $error['message'] ?? 'Unknown error',
                'type' => $error['type'] ?? 'Unknown',
                'code' => $error['code'] ?? $response->status(),
                'fbtrace_id' => $error['fbtrace_id'] ?? null,
                'error_user_title' => $error['error_user_title'] ?? null,
                'error_user_msg' => $error['error_user_msg'] ?? null,
            ],
        ];
    }

    public function uploadMedia(string $phoneNumberId, string $accessToken, $file, string $mimeType): array
    {
        $response = Http::withHeaders([
            'Authorization' => 'Bearer ' . $accessToken,
        ])->attach(
            'file', file_get_contents($file->getPathname()), $file->getClientOriginalName()
        )->post("{$this->baseUrl}/{$phoneNumberId}/media", [
            'messaging_product' => 'whatsapp',
        ]);

        if ($response->failed()) {
            Log::error('Graph API media upload failed', [
                'phone_number_id' => $phoneNumberId,
                'response' => $response->json(),
            ]);
            return $this->handleError($response);
        }

        return ['success' => true, 'id' => $response->json('id')];
    }

    public function getBaseUrl(): string
    {
        return $this->baseUrl;
    }
}