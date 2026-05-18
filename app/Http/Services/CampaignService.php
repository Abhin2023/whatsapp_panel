<?php

namespace App\Http\Services;

use App\Models\Campaign;
use App\Models\CampaignRecipient;
use App\Models\WhatsappMessageTemplate;
use App\Jobs\ProcessCampaignJob;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use PhpOffice\PhpSpreadsheet\IOFactory;

class CampaignService
{
    public function list(int $wabaId): array
    {
        return Campaign::where('whatsapp_business_account_id', $wabaId)
            ->with('template')
            ->orderBy('created_at', 'desc')
            ->get()
            ->map(fn($c) => [
                'id' => $c->id,
                'name' => $c->name,
                'status' => $c->status,
                'total_recipients' => $c->total_recipients,
                'sent_count' => $c->sent_count,
                'delivered_count' => $c->delivered_count,
                'read_count' => $c->read_count,
                'failed_count' => $c->failed_count,
                'progress' => $c->progress(),
                'interval_seconds' => $c->interval_seconds,
                'started_at' => $c->started_at,
                'completed_at' => $c->completed_at,
                'created_at' => $c->created_at,
                'template_name' => $c->template?->name,
                'created_by_name' => $c->creator?->name,
            ])->toArray();
    }

    public function get(int $id): array
    {
        $campaign = Campaign::with(['template', 'creator', 'recipients' => function ($q) {
            $q->orderBy('created_at');
        }])->findOrFail($id);

        return [
            'id' => $campaign->id,
            'whatsapp_business_account_id' => $campaign->whatsapp_business_account_id,
            'name' => $campaign->name,
            'status' => $campaign->status,
            'template_id' => $campaign->template_id,
            'template' => $campaign->template,
            'total_recipients' => $campaign->total_recipients,
            'sent_count' => $campaign->sent_count,
            'delivered_count' => $campaign->delivered_count,
            'read_count' => $campaign->read_count,
            'failed_count' => $campaign->failed_count,
            'progress' => $campaign->progress(),
            'interval_seconds' => $campaign->interval_seconds,
            'scheduled_at' => $campaign->scheduled_at,
            'started_at' => $campaign->started_at,
            'completed_at' => $campaign->completed_at,
            'created_at' => $campaign->created_at,
            'created_by_name' => $campaign->creator?->name,
            'recipients' => $campaign->recipients->map(fn($r) => [
                'id' => $r->id,
                'phone' => $r->phone,
                'variables' => $r->variables,
                'status' => $r->status,
                'message_id' => $r->message_id,
                'error' => $r->error,
                'sent_at' => $r->sent_at,
                'delivered_at' => $r->delivered_at,
                'read_at' => $r->read_at,
            ]),
        ];
    }

    public function create(array $data, int $userId): array
    {
        DB::beginTransaction();
        try {
            $campaign = Campaign::create([
                'whatsapp_business_account_id' => $data['waba_id'],
                'created_by' => $userId,
                'template_id' => $data['template_id'] ?? null,
                'name' => $data['name'],
                'message_body' => $data['message_body'] ?? null,
                'status' => 'draft',
                'interval_seconds' => $data['interval_seconds'] ?? 3,
            ]);

            if (!empty($data['contacts'])) {
                foreach ($data['contacts'] as $contact) {
                    CampaignRecipient::create([
                        'campaign_id' => $campaign->id,
                        'phone' => $contact['phone'],
                        'variables' => $contact['variables'] ?? null,
                    ]);
                }
                $campaign->update(['total_recipients' => count($data['contacts'])]);
            }

            DB::commit();
            return ['success' => true, 'campaign' => $this->get($campaign->id)];
        } catch (\Exception $e) {
            DB::rollBack();
            Log::error('Campaign create failed', ['error' => $e->getMessage()]);
            return ['success' => false, 'error' => $e->getMessage()];
        }
    }

    public function start(int $id): array
    {
        $campaign = Campaign::findOrFail($id);
        if ($campaign->isRunning()) {
            return ['success' => false, 'error' => 'Campaign is already running'];
        }

        $recipients = $campaign->recipients()->where('status', 'pending')->count();
        if ($recipients === 0) {
            return ['success' => false, 'error' => 'No pending recipients'];
        }

        $campaign->update([
            'status' => 'running',
            'started_at' => $campaign->started_at ?? now(),
        ]);

        $cursor = Cache::get("campaign_cursor:{$id}");
        ProcessCampaignJob::dispatch($campaign->id, $cursor);

        return ['success' => true];
    }

    public function pause(int $id): array
    {
        $campaign = Campaign::findOrFail($id);
        if (!$campaign->isRunning()) {
            return ['success' => false, 'error' => 'Campaign is not running'];
        }

        $campaign->update(['status' => 'paused']);
        return ['success' => true];
    }

    public function delete(int $id): array
    {
        $campaign = Campaign::findOrFail($id);
        if ($campaign->isRunning()) {
            return ['success' => false, 'error' => 'Cannot delete a running campaign'];
        }
        $campaign->recipients()->delete();
        $campaign->delete();
        return ['success' => true];
    }

    public function parseExcel(\Illuminate\Http\UploadedFile $file): array
    {
        try {
            $spreadsheet = IOFactory::load($file->getPathname());
            $worksheet = $spreadsheet->getActiveSheet();
            $rows = $worksheet->toArray();

            if (empty($rows) || count($rows) < 2) {
                return ['success' => false, 'error' => 'File is empty or has no data rows'];
            }

            $headers = array_map('trim', $rows[0]);
            $phoneColumn = null;
            foreach ($headers as $i => $h) {
                if (in_array(strtolower($h), ['phone', 'phone_number', 'mobile', 'whatsapp', 'number', 'telefon'])) {
                    $phoneColumn = $i;
                    break;
                }
            }
            if ($phoneColumn === null) {
                $phoneColumn = 0;
            }

            $variableColumns = [];
            foreach ($headers as $i => $h) {
                if ($i !== $phoneColumn) {
                    $variableColumns[$h] = $i;
                }
            }

            $contacts = [];
            for ($i = 1; $i < count($rows); $i++) {
                $row = $rows[$i];
                if (empty($row[$phoneColumn])) continue;

                $phone = preg_replace('/[^0-9]/', '', $row[$phoneColumn]);

                $variables = [];
                foreach ($variableColumns as $key => $colIdx) {
                    if (!empty($row[$colIdx])) {
                        $variables[$key] = $row[$colIdx];
                    }
                }

                $contacts[] = [
                    'phone' => $phone,
                    'variables' => $variables,
                ];
            }

            $spreadsheet->disconnectWorksheets();
            unset($spreadsheet);

            return [
                'success' => true,
                'contacts' => $contacts,
                'total' => count($contacts),
                'headers' => $headers,
                'phone_column' => $headers[$phoneColumn],
                'variable_columns' => array_keys($variableColumns),
            ];
        } catch (\Exception $e) {
            return ['success' => false, 'error' => 'Failed to parse file: ' . $e->getMessage()];
        }
    }

    public function downloadReport(int $id): string
    {
        $campaign = Campaign::with('recipients')->findOrFail($id);
        $filename = storage_path("app/campaign_{$id}_report.csv");
        $handle = fopen($filename, 'w');
        fputcsv($handle, ['Phone', 'Status', 'Message ID', 'Error', 'Sent At', 'Delivered At', 'Read At']);

        foreach ($campaign->recipients as $r) {
            fputcsv($handle, [
                $r->phone,
                $r->status,
                $r->message_id,
                $r->error,
                $r->sent_at?->toDateTimeString(),
                $r->delivered_at?->toDateTimeString(),
                $r->read_at?->toDateTimeString(),
            ]);
        }
        fclose($handle);
        return $filename;
    }
}
