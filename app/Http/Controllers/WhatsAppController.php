<?php

namespace App\Http\Controllers;

use App\Http\Services\Meta\MessagingService;
use App\Http\Services\Meta\TemplateService;
use App\Http\Services\Meta\ContactService;
use App\Http\Services\Meta\GraphApiService;
use App\Http\Services\Meta\TokenService;
use App\Models\WhatsappBusinessAccount;
use App\Models\WhatsappConversation;
use App\Models\WhatsappAnalytic;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class WhatsAppController extends Controller
{
    public function conversations(Request $request, int $wabaId)
    {
        $waba = WhatsappBusinessAccount::where('id', $wabaId)->where('user_id', auth()->id())->first();
        if (!$waba) {
            return response()->json(['success' => false, 'error' => 'WABA not found'], 404);
        }

        $status = $request->get('status');
        
        $graphApi = new GraphApiService();
        $tokenService = new TokenService($graphApi);
        $messagingService = new MessagingService($graphApi, $tokenService);

        $conversations = $messagingService->getConversations($wabaId, $status);

        return response()->json([
            'success' => true,
            'conversations' => $conversations,
        ]);
    }

    public function messages(Request $request, int $conversationId)
    {
        $conversation = WhatsappConversation::where('id', $conversationId)
            ->whereHas('waba', fn($q) => $q->where('user_id', auth()->id()))
            ->first();
        if (!$conversation) {
            return response()->json(['success' => false, 'error' => 'Conversation not found'], 404);
        }

        $graphApi = new GraphApiService();
        $tokenService = new TokenService($graphApi);
        $messagingService = new MessagingService($graphApi, $tokenService);

        $messages = $messagingService->getConversationMessages($conversationId);

        return response()->json([
            'success' => true,
            'messages' => $messages,
        ]);
    }

    public function sendMessage(Request $request)
    {
        $request->validate([
            'waba_id' => 'required|integer',
            'to' => 'required|string',
            'message' => 'required|string',
        ]);

        $waba = WhatsappBusinessAccount::where('id', $request->waba_id)->where('user_id', auth()->id())->first();
        if (!$waba) {
            return response()->json(['success' => false, 'error' => 'WABA not found'], 404);
        }

        $graphApi = new GraphApiService();
        $tokenService = new TokenService($graphApi);
        $messagingService = new MessagingService($graphApi, $tokenService);

        $result = $messagingService->sendMessage(
            $request->waba_id,
            $request->to,
            $request->message,
            $request->template_name
        );

        return response()->json($result, $result['success'] ? 200 : 400);
    }

    public function sendTemplateMessage(Request $request)
    {
        $request->validate([
            'waba_id' => 'required|integer',
            'to' => 'required|string',
            'template_name' => 'required|string',
        ]);

        $waba = WhatsappBusinessAccount::where('id', $request->waba_id)->where('user_id', auth()->id())->first();
        if (!$waba) {
            return response()->json(['success' => false, 'error' => 'WABA not found'], 404);
        }

        $graphApi = new GraphApiService();
        $tokenService = new TokenService($graphApi);
        $messagingService = new MessagingService($graphApi, $tokenService);

        $result = $messagingService->sendTemplateMessage(
            $request->waba_id,
            $request->to,
            $request->template_name,
            $request->components ?? []
        );

        return response()->json($result, $result['success'] ? 200 : 400);
    }

    public function unreadCount(Request $request)
    {
        $total = WhatsappConversation::whereHas('waba', fn($q) => $q->where('user_id', auth()->id()))
            ->sum('unread_count');

        return response()->json(['success' => true, 'total' => (int) $total]);
    }

    public function markConversationRead(Request $request, int $conversationId)
    {
        $conversation = WhatsappConversation::where('id', $conversationId)
            ->whereHas('waba', fn($q) => $q->where('user_id', auth()->id()))
            ->first();

        if (!$conversation) {
            return response()->json(['success' => false, 'error' => 'Conversation not found'], 404);
        }

        $conversation->update(['unread_count' => 0]);

        return response()->json(['success' => true]);
    }

    public function closeConversation(Request $request, int $conversationId)
    {
        $conversation = WhatsappConversation::where('id', $conversationId)
            ->whereHas('waba', fn($q) => $q->where('user_id', auth()->id()))
            ->first();

        if (!$conversation) {
            return response()->json(['success' => false, 'error' => 'Conversation not found'], 404);
        }

        $conversation->update(['status' => 'closed']);

        $analytic = WhatsappAnalytic::where('whatsapp_business_account_id', $conversation->whatsapp_business_account_id)
            ->where('date', now()->toDateString())
            ->first();

        if ($analytic) {
            $analytic->increment('conversations_ended');
        }

        return response()->json(['success' => true]);
    }

    public function getTemplates(Request $request, int $wabaId)
    {
        $waba = WhatsappBusinessAccount::where('id', $wabaId)->where('user_id', auth()->id())->first();
        if (!$waba) {
            return response()->json(['success' => false, 'error' => 'WABA not found'], 404);
        }

        $graphApi = new GraphApiService();
        $tokenService = new TokenService($graphApi);
        $templateService = new TemplateService($graphApi, $tokenService);

        $templates = $templateService->getLocalTemplates($wabaId);

        return response()->json([
            'success' => true,
            'templates' => $templates,
        ]);
    }

    public function syncTemplates(Request $request, int $wabaId)
    {
        $waba = WhatsappBusinessAccount::where('id', $wabaId)->where('user_id', auth()->id())->first();
        if (!$waba) {
            return response()->json(['success' => false, 'error' => 'WABA not found'], 404);
        }

        $graphApi = new GraphApiService();
        $tokenService = new TokenService($graphApi);
        $templateService = new TemplateService($graphApi, $tokenService);

        $result = $templateService->getTemplates($wabaId);

        return response()->json($result, $result['success'] ? 200 : 400);
    }

    public function uploadTemplateMedia(Request $request, int $wabaId)
    {
        $request->validate([
            'file' => 'required|file|mimes:jpeg,png,jpg,gif,webp,mp4,pdf,doc,docx|max:10240',
        ]);

        $waba = WhatsappBusinessAccount::where('id', $wabaId)->where('user_id', auth()->id())->first();
        if (!$waba) {
            return response()->json(['success' => false, 'error' => 'WABA not found'], 404);
        }

        $graphApi = new GraphApiService();
        $tokenService = new TokenService($graphApi);

        $file = $request->file('file');

        $result = $graphApi->uploadMedia(
            $waba->phone_number_id,
            $tokenService->decryptToken($waba->access_token),
            $file,
            $file->getMimeType()
        );

        return response()->json($result, ($result['success'] ?? false) ? 200 : 400);
    }

    public function createTemplate(Request $request, int $wabaId)
    {
        $request->validate([
            'name' => 'required|string',
            'body' => 'required|string',
            'category' => 'nullable|string',
            'language' => 'nullable|string',
            'header_format' => 'nullable|string|in:NONE,TEXT,IMAGE,DOCUMENT,VIDEO',
            'header' => 'nullable|string',
            'header_is_handle' => 'nullable|boolean',
            'footer' => 'nullable|string',
            'buttons' => 'nullable|array',
            'buttons.*.type' => 'required|string|in:QUICK_REPLY,URL,PHONE_NUMBER,COPY_CODE',
            'buttons.*.text' => 'required|string',
            'buttons.*.url' => 'nullable|string',
            'buttons.*.phone_number' => 'nullable|string',
        ]);

        $waba = WhatsappBusinessAccount::where('id', $wabaId)->where('user_id', auth()->id())->first();
        if (!$waba) {
            return response()->json(['success' => false, 'error' => 'WABA not found'], 404);
        }

        $graphApi = new GraphApiService();
        $tokenService = new TokenService($graphApi);
        $templateService = new TemplateService($graphApi, $tokenService);

        $result = $templateService->createTemplate($wabaId, $request->all());

        return response()->json($result, $result['success'] ? 201 : 400);
    }

    public function deleteTemplate(Request $request, int $templateId)
    {
        $template = \App\Models\WhatsappMessageTemplate::where('id', $templateId)
            ->whereHas('waba', fn($q) => $q->where('user_id', auth()->id()))
            ->first();
        if (!$template) {
            return response()->json(['success' => false, 'error' => 'Template not found'], 404);
        }

        $graphApi = new GraphApiService();
        $tokenService = new TokenService($graphApi);
        $templateService = new TemplateService($graphApi, $tokenService);

        $result = $templateService->deleteLocalTemplate($templateId);

        return response()->json($result, $result['success'] ? 200 : 400);
    }

    public function getContacts(Request $request, int $wabaId)
    {
        $waba = WhatsappBusinessAccount::where('id', $wabaId)->where('user_id', auth()->id())->first();
        if (!$waba) {
            return response()->json(['success' => false, 'error' => 'WABA not found'], 404);
        }

        $search = $request->get('search');
        
        $contactService = new ContactService();
        $contacts = $contactService->getContacts($wabaId, $search);

        return response()->json([
            'success' => true,
            'contacts' => $contacts,
        ]);
    }

    public function createContact(Request $request, int $wabaId)
    {
        $request->validate([
            'phone' => 'required|string',
        ]);

        $waba = WhatsappBusinessAccount::where('id', $wabaId)->where('user_id', auth()->id())->first();
        if (!$waba) {
            return response()->json(['success' => false, 'error' => 'WABA not found'], 404);
        }

        $contactService = new ContactService();
        $result = $contactService->createContact($wabaId, $request->all());

        return response()->json($result, $result['success'] ? 201 : 400);
    }

    public function updateContact(Request $request, int $contactId)
    {
        $contact = \App\Models\WhatsappContact::where('id', $contactId)
            ->whereHas('waba', fn($q) => $q->where('user_id', auth()->id()))
            ->first();
        if (!$contact) {
            return response()->json(['success' => false, 'error' => 'Contact not found'], 404);
        }

        $contactService = new ContactService();
        $result = $contactService->updateContact($contactId, $request->all());

        return response()->json($result, $result['success'] ? 200 : 400);
    }

    public function deleteContact(Request $request, int $contactId)
    {
        $contact = \App\Models\WhatsappContact::where('id', $contactId)
            ->whereHas('waba', fn($q) => $q->where('user_id', auth()->id()))
            ->first();
        if (!$contact) {
            return response()->json(['success' => false, 'error' => 'Contact not found'], 404);
        }

        $contactService = new ContactService();
        $result = $contactService->deleteContact($contactId);

        return response()->json($result, $result['success'] ? 200 : 400);
    }

    public function importContacts(Request $request, int $wabaId)
    {
        $waba = WhatsappBusinessAccount::where('id', $wabaId)->where('user_id', auth()->id())->first();
        if (!$waba) {
            return response()->json(['success' => false, 'error' => 'WABA not found'], 404);
        }

        $contactService = new ContactService();
        $result = $contactService->importFromConversations($wabaId);

        return response()->json($result);
    }

    public function analytics(Request $request, int $wabaId)
    {
        $waba = WhatsappBusinessAccount::where('id', $wabaId)->where('user_id', auth()->id())->first();
        if (!$waba) {
            return response()->json(['success' => false, 'error' => 'WABA not found'], 404);
        }

        $days = $request->get('days', 30);
        
        $analytics = WhatsappAnalytic::where('whatsapp_business_account_id', $wabaId)
            ->where('date', '>=', now()->subDays($days))
            ->orderBy('date', 'asc')
            ->get();

        $conversations = WhatsappConversation::where('whatsapp_business_account_id', $wabaId)
            ->selectRaw('DATE(created_at) as date, COUNT(*) as total, SUM(CASE WHEN status = "open" THEN 1 ELSE 0 END) as open_conversations')
            ->groupBy('date')
            ->get();

        return response()->json([
            'success' => true,
            'analytics' => $analytics,
            'conversations' => $conversations,
            'summary' => [
                'total_messages_sent' => $analytics->sum('messages_sent'),
                'total_messages_received' => $analytics->sum('messages_received'),
                'total_conversations' => $conversations->sum('total'),
                'open_conversations' => $conversations->sum('open_conversations'),
            ],
        ]);
    }
}