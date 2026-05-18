<?php

namespace App\Http\Controllers;

use App\Http\Services\CampaignService;
use App\Models\Campaign;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class CampaignController extends Controller
{
    private CampaignService $campaignService;

    public function __construct()
    {
        $this->campaignService = new CampaignService();
    }

    public function index()
    {
        return inertia('Campaigns');
    }

    public function list(Request $request)
    {
        $wabaId = $request->get('waba_id');
        if (!$wabaId) {
            return response()->json(['success' => false, 'error' => 'waba_id required'], 400);
        }

        $campaigns = $this->campaignService->list($wabaId);
        return response()->json(['success' => true, 'campaigns' => $campaigns]);
    }

    public function show(int $id)
    {
        try {
            $campaign = $this->campaignService->get($id);
            return response()->json(['success' => true, 'campaign' => $campaign]);
        } catch (\Exception $e) {
            return response()->json(['success' => false, 'error' => 'Campaign not found'], 404);
        }
    }

    public function store(Request $request)
    {
        $request->validate([
            'waba_id' => 'required|integer|exists:whatsapp_business_accounts,id',
            'name' => 'required|string|max:255',
            'template_id' => 'nullable|integer|exists:whatsapp_message_templates,id',
            'message_body' => 'nullable|string',
            'contacts' => 'required|array|min:1',
            'contacts.*.phone' => 'required|string',
            'interval_seconds' => 'nullable|integer|min:1|max:60',
        ]);

        $result = $this->campaignService->create($request->all(), Auth::id());
        return response()->json($result, $result['success'] ? 201 : 400);
    }

    public function start(Request $request, int $id)
    {
        $result = $this->campaignService->start($id);
        return response()->json($result, $result['success'] ? 200 : 400);
    }

    public function pause(Request $request, int $id)
    {
        $result = $this->campaignService->pause($id);
        return response()->json($result, $result['success'] ? 200 : 400);
    }

    public function destroy(int $id)
    {
        $result = $this->campaignService->delete($id);
        return response()->json($result, $result['success'] ? 200 : 400);
    }

    public function importContacts(Request $request)
    {
        $request->validate([
            'file' => 'required|file|mimes:xlsx,xls,csv',
        ]);

        $result = $this->campaignService->parseExcel($request->file('file'));
        return response()->json($result, $result['success'] ? 200 : 400);
    }

    public function downloadReport(int $id)
    {
        try {
            $path = $this->campaignService->downloadReport($id);
            return response()->download($path, "campaign_{$id}_report.csv")->deleteFileAfterSend(true);
        } catch (\Exception $e) {
            return response()->json(['success' => false, 'error' => 'Report not available'], 404);
        }
    }

    public function templates(Request $request)
    {
        $wabaId = $request->get('waba_id');
        if (!$wabaId) {
            return response()->json(['success' => false, 'error' => 'waba_id required'], 400);
        }

        $templates = \App\Models\WhatsappMessageTemplate::where('whatsapp_business_account_id', $wabaId)
            ->orderBy('name')
            ->get(['id', 'name', 'body', 'components']);

        return response()->json(['success' => true, 'templates' => $templates]);
    }
}
