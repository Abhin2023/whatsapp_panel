<?php

namespace App\Http\Services\Meta;

use App\Models\WhatsappBusinessAccount;
use App\Models\WhatsappMessageTemplate;
use Illuminate\Support\Facades\Log;

class TemplateService
{
    private GraphApiService $graphApi;
    private TokenService $tokenService;

    public function __construct(GraphApiService $graphApi, TokenService $tokenService)
    {
        $this->graphApi = $graphApi;
        $this->tokenService = $tokenService;
    }

    public function getTemplates(int $wabaId): array
    {
        $waba = WhatsappBusinessAccount::find($wabaId);

        if (!$waba) {
            return ['success' => false, 'error' => 'WABA not found'];
        }

        $decryptedToken = $this->tokenService->decryptToken($waba->access_token);

        $response = $this->graphApi->get("{$waba->waba_id}/message_templates", $decryptedToken, [
            'fields' => 'id,name,language,category,components,status,template_info',
        ]);

        if (isset($response['error'])) {
            Log::error('Failed to fetch templates', [
                'waba_id' => $waba->waba_id,
                'error' => $response['error'],
            ]);
            return ['success' => false, 'error' => $response['error']];
        }

        foreach ($response['data'] ?? [] as $template) {
            WhatsappMessageTemplate::updateOrCreate(
                ['meta_template_id' => $template['id']],
                [
                    'whatsapp_business_account_id' => $waba->id,
                    'name' => $template['name'],
                    'category' => $template['category'],
                    'status' => $template['status'] ?? null,
                    'meta_template_id' => $template['id'],
                    'components' => $template['components'] ?? null,
                    'body' => $this->extractBodyFromComponents($template['components'] ?? []),
                    'language' => $template['language']['code'] ?? 'en',
                ]
            );
        }

        return [
            'success' => true,
            'templates' => $response['data'] ?? [],
        ];
    }

    public function getTemplateDetails(int $wabaId, string $templateId): array
    {
        $waba = WhatsappBusinessAccount::find($wabaId);

        if (!$waba) {
            return ['success' => false, 'error' => 'WABA not found'];
        }

        $decryptedToken = $this->tokenService->decryptToken($waba->access_token);

        $response = $this->graphApi->get($templateId, $decryptedToken, [
            'fields' => 'id,name,language,category,components,status,template_info',
        ]);

        if (isset($response['error'])) {
            return ['success' => false, 'error' => $response['error']];
        }

        return [
            'success' => true,
            'template' => $response,
        ];
    }

    public function createTemplate(int $wabaId, array $templateData): array
    {
        $waba = WhatsappBusinessAccount::find($wabaId);

        if (!$waba) {
            return ['success' => false, 'error' => 'WABA not found'];
        }

        $decryptedToken = $this->tokenService->decryptToken($waba->access_token);

        $payload = [
            'name' => $templateData['name'],
            'language' => $templateData['language'] ?? 'en',
            'category' => $templateData['category'] ?? 'UTILITY',
            'components' => $this->buildComponents($templateData),
        ];

        $response = $this->graphApi->post("{$waba->waba_id}/message_templates", $decryptedToken, $payload);

        if (isset($response['error'])) {
            Log::error('Failed to create template', [
                'waba_id' => $waba->waba_id,
                'error' => $response['error'],
            ]);
            return ['success' => false, 'error' => $response['error']];
        }

        $localTemplate = WhatsappMessageTemplate::create([
            'whatsapp_business_account_id' => $waba->id,
            'meta_template_id' => $response['id'] ?? null,
            'name' => $templateData['name'],
            'body' => $templateData['body'] ?? '',
            'language' => $templateData['language'] ?? 'en',
            'category' => $templateData['category'] ?? 'UTILITY',
            'status' => 'PENDING',
            'components' => $templateData['components'] ?? null,
        ]);

        Log::info('Template created', [
            'template_id' => $response['id'],
            'name' => $templateData['name'],
        ]);

        return [
            'success' => true,
            'template' => [
                'id' => $response['id'],
                'local_id' => $localTemplate->id,
            ],
        ];
    }

    public function getLocalTemplates(int $wabaId): array
    {
        return WhatsappMessageTemplate::where('whatsapp_business_account_id', $wabaId)
            ->orderBy('created_at', 'desc')
            ->get()
            ->map(function ($template) {
                return [
                    'id' => $template->id,
                    'meta_template_id' => $template->meta_template_id,
                    'name' => $template->name,
                    'body' => $template->body,
                    'language' => $template->language,
                    'category' => $template->category,
                    'status' => $template->status,
                    'created_at' => $template->created_at,
                ];
            })
            ->toArray();
    }

    public function saveLocalTemplate(int $wabaId, array $data): array
    {
        $template = WhatsappMessageTemplate::updateOrCreate(
            ['id' => $data['id'] ?? null],
            [
                'whatsapp_business_account_id' => $wabaId,
                'name' => $data['name'],
                'body' => $data['body'],
                'language' => $data['language'] ?? 'en',
                'category' => $data['category'] ?? 'UTILITY',
                'components' => $data['components'] ?? null,
            ]
        );

        return [
            'success' => true,
            'template' => [
                'id' => $template->id,
                'name' => $template->name,
            ],
        ];
    }

    public function deleteLocalTemplate(int $templateId): array
    {
        $template = WhatsappMessageTemplate::find($templateId);

        if (!$template) {
            return ['success' => false, 'error' => 'Template not found'];
        }

        $template->delete();

        return ['success' => true];
    }

    private function extractBodyFromComponents(array $components): string
    {
        foreach ($components as $component) {
            if ($component['type'] === 'BODY') {
                return $component['text'] ?? '';
            }
        }
        return '';
    }

    private function buildComponents(array $data): array
    {
        $components = [
            [
                'type' => 'BODY',
                'text' => $data['body'] ?? '',
            ],
        ];

        if (!empty($data['header'])) {
            $format = $data['header_format'] ?? 'TEXT';
            $headerComponent = [
                'type' => 'HEADER',
                'format' => $format,
            ];
            if (in_array($format, ['IMAGE', 'DOCUMENT', 'VIDEO']) && !empty($data['header_is_handle'])) {
                $headerComponent['example'] = ['header_handle' => [$data['header']]];
            } else {
                $headerComponent['text'] = $data['header'];
            }
            $components[] = $headerComponent;
        }

        if (!empty($data['footer'])) {
            $components[] = [
                'type' => 'FOOTER',
                'text' => $data['footer'],
            ];
        }

        if (!empty($data['buttons'])) {
            $components[] = [
                'type' => 'BUTTONS',
                'buttons' => $data['buttons'],
            ];
        }

        return $components;
    }
}