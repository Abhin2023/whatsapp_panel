<?php

use App\Http\Controllers\ProfileController;
use App\Http\Controllers\AdminController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\SuperAdminController;
use App\Http\Controllers\WhatsappSignupController;
use App\Http\Controllers\WhatsappWebhookController;
use App\Http\Controllers\WhatsAppController;
use App\Http\Controllers\CampaignController;
use App\Http\Controllers\ChatbotController;
use Illuminate\Foundation\Application;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', function () {
    return Inertia::render('Welcome', [
        'canLogin' => Route::has('login'),
        'canRegister' => Route::has('register'),
        'auth' => ['user' => request()->user()],
    ]);
})->name('home');

Route::get('/dashboard', function () {
    return Inertia::render('Dashboard');
})->middleware(['auth', 'verified'])->name('dashboard');

Route::get('/chat', function () {
    return Inertia::render('Chat');
})->middleware(['auth', 'verified'])->name('chat');

Route::get('/templates', function () {
    return Inertia::render('Templates');
})->middleware(['auth', 'verified'])->name('templates');

Route::get('/contacts', function () {
    return Inertia::render('Contacts');
})->middleware(['auth', 'verified'])->name('contacts');

Route::get('/chatbot', [ChatbotController::class, 'index'])
    ->middleware(['auth', 'verified'])->name('chatbot');

Route::get('/campaigns', [CampaignController::class, 'index'])
    ->middleware(['auth', 'verified'])->name('campaigns');

Route::get('/settings', function () {
    return Inertia::render('Settings');
})->middleware(['auth', 'verified'])->name('settings');

Route::get('/accept-invitation/{token}', [AdminController::class, 'acceptInvitation'])
    ->name('accept.invitation');

Route::middleware(['auth', 'super_admin'])->group(function () {
    Route::get('/super/dashboard', [SuperAdminController::class, 'dashboard'])->name('super.dashboard');
    Route::get('/super/plans', [SuperAdminController::class, 'plansPage'])->name('super.plans');
    Route::get('/super/tenants', [SuperAdminController::class, 'tenantsPage'])->name('super.tenants');
    Route::get('/super/tenants/{id}', [SuperAdminController::class, 'tenantDetailPage'])->name('super.tenants.detail');
});

Route::prefix('api')->group(function () {
    Route::post('/auth/login', [AuthController::class, 'login']);
    Route::post('/auth/register', [AuthController::class, 'register']);
    Route::get('/auth/me', [AuthController::class, 'me']);
    Route::post('/auth/logout', [AuthController::class, 'logout']);

    Route::post('/tenant/register', [AdminController::class, 'registerTenant']);

    Route::post('/accept-invitation', [AdminController::class, 'completeInvitation']);

    Route::middleware('auth')->group(function () {
        Route::get('/admin/me', [AdminController::class, 'getCurrentUser']);
        Route::get('/admin/tenant/stats', [AdminController::class, 'getTenantStats']);
        Route::get('/admin/tenant', [AdminController::class, 'getTenantInfo']);
        Route::put('/admin/tenant', [AdminController::class, 'updateTenant']);
        
        Route::get('/admin/users', [AdminController::class, 'getUsers']);
        Route::post('/admin/users', [AdminController::class, 'createUser']);
        Route::put('/admin/users/{id}', [AdminController::class, 'updateUser']);
        Route::delete('/admin/users/{id}', [AdminController::class, 'deleteUser']);
        
        Route::get('/admin/permissions', [AdminController::class, 'getPermissions']);
        Route::put('/admin/users/{id}/permissions', [AdminController::class, 'updateUserPermissions']);

        Route::post('/admin/invite', [AdminController::class, 'inviteUser']);
        Route::get('/admin/invitations', [AdminController::class, 'getInvitations']);
        Route::post('/admin/invitations/{id}/resend', [AdminController::class, 'resendInvitation']);
        Route::delete('/admin/invitations/{id}', [AdminController::class, 'cancelInvitation']);

        Route::get('/admin/plans', [AdminController::class, 'getPlans']);
        Route::post('/admin/upgrade', [AdminController::class, 'upgradePlan']);
        Route::post('/admin/cancel', [AdminController::class, 'cancelSubscription']);

        Route::put('/profile/update', [ProfileController::class, 'apiUpdate']);
        Route::put('/profile/password', [ProfileController::class, 'apiChangePassword']);

        Route::prefix('whatsapp')->group(function () {
            Route::get('/embedded-signup/callback', [WhatsappSignupController::class, 'callback']);
            Route::post('/embedded-signup/callback', [WhatsappSignupController::class, 'callback']);
            Route::get('/embedded-signup/url', [WhatsappSignupController::class, 'getOnboardingUrl']);
            
            Route::post('/manual-connect', [WhatsappSignupController::class, 'manualConnect']);
            Route::post('/manual-connect/test', [WhatsappSignupController::class, 'testManualConnection']);

            Route::post('/waba/create', [WhatsappSignupController::class, 'createWaba']);
            Route::get('/wabas', [WhatsappSignupController::class, 'getWabas']);
            
            Route::get('/phone-numbers/{wabaId}', [WhatsappSignupController::class, 'getPhoneNumbers']);
            Route::post('/register-number', [WhatsappSignupController::class, 'registerPhoneNumber']);
            
            Route::get('/conversations/{wabaId}', [WhatsAppController::class, 'conversations']);
            Route::get('/messages/{conversationId}', [WhatsAppController::class, 'messages']);
            Route::post('/send', [WhatsAppController::class, 'sendMessage'])->middleware('throttle:30,1');
            Route::post('/send-template', [WhatsAppController::class, 'sendTemplateMessage'])->middleware('throttle:30,1');
            Route::post('/close-conversation/{conversationId}', [WhatsAppController::class, 'closeConversation']);
            Route::post('/conversations/{conversationId}/read', [WhatsAppController::class, 'markConversationRead']);
            
            Route::get('/templates/{wabaId}', [WhatsAppController::class, 'getTemplates']);
            Route::post('/templates/sync/{wabaId}', [WhatsAppController::class, 'syncTemplates']);
            Route::post('/templates/upload-media/{wabaId}', [WhatsAppController::class, 'uploadTemplateMedia']);
            Route::post('/templates/{wabaId}', [WhatsAppController::class, 'createTemplate']);
            Route::delete('/templates/{templateId}', [WhatsAppController::class, 'deleteTemplate']);
            
            Route::get('/contacts/{wabaId}', [WhatsAppController::class, 'getContacts']);
            Route::post('/contacts/{wabaId}', [WhatsAppController::class, 'createContact']);
            Route::put('/contacts/{contactId}', [WhatsAppController::class, 'updateContact']);
            Route::delete('/contacts/{contactId}', [WhatsAppController::class, 'deleteContact']);
            Route::post('/contacts/import/{wabaId}', [WhatsAppController::class, 'importContacts']);
            
            Route::get('/analytics/{wabaId}', [WhatsAppController::class, 'analytics']);
            Route::get('/unread-count', [WhatsAppController::class, 'unreadCount']);

            Route::prefix('chatbots')->group(function () {
                Route::get('/', [ChatbotController::class, 'list']);
                Route::post('/', [ChatbotController::class, 'store']);
                Route::get('/{id}', [ChatbotController::class, 'show'])->whereNumber('id');
                Route::put('/{id}', [ChatbotController::class, 'update'])->whereNumber('id');
                Route::post('/{id}/activate', [ChatbotController::class, 'activate'])->whereNumber('id');
                Route::post('/{id}/deactivate', [ChatbotController::class, 'deactivate'])->whereNumber('id');
                Route::delete('/{id}', [ChatbotController::class, 'destroy'])->whereNumber('id');
                Route::get('/{id}/export', [ChatbotController::class, 'export'])->whereNumber('id');
                Route::post('/import', [ChatbotController::class, 'import']);
            });

            Route::prefix('campaigns')->group(function () {
                Route::get('/', [CampaignController::class, 'list']);
                Route::post('/', [CampaignController::class, 'store']);
                Route::get('/templates/list', [CampaignController::class, 'templates']);
                Route::post('/import-contacts', [CampaignController::class, 'importContacts']);
                Route::get('/{id}', [CampaignController::class, 'show'])->whereNumber('id');
                Route::post('/{id}/start', [CampaignController::class, 'start'])->whereNumber('id');
                Route::post('/{id}/pause', [CampaignController::class, 'pause'])->whereNumber('id');
                Route::post('/{id}/resume', [CampaignController::class, 'start'])->whereNumber('id');
                Route::delete('/{id}', [CampaignController::class, 'destroy'])->whereNumber('id');
                Route::get('/{id}/download', [CampaignController::class, 'downloadReport'])->whereNumber('id');
            });
        });
    });

    Route::middleware(['auth', 'super_admin'])->group(function () {
        Route::get('/super/stats', [SuperAdminController::class, 'getStats']);
        
        Route::get('/super/plans', [SuperAdminController::class, 'getPlans']);
        Route::post('/super/plans', [SuperAdminController::class, 'createPlan']);
        Route::put('/super/plans/{id}', [SuperAdminController::class, 'updatePlan']);
        Route::delete('/super/plans/{id}', [SuperAdminController::class, 'deletePlan']);

        Route::get('/super/tenants', [SuperAdminController::class, 'getTenants']);
        Route::get('/super/tenants/{id}', [SuperAdminController::class, 'getTenantById']);
        Route::put('/super/tenants/{id}/status', [SuperAdminController::class, 'updateTenantStatus']);
        Route::post('/super/tenants/{id}/extend', [SuperAdminController::class, 'extendSubscription']);
        Route::post('/super/tenants/{id}/change-plan', [SuperAdminController::class, 'changeTenantPlan']);
    });

    Route::get('/whatsapp/webhook', [WhatsappWebhookController::class, 'handle'])->middleware('throttle:200,1');
    Route::post('/whatsapp/webhook', [WhatsappWebhookController::class, 'handle'])->middleware('throttle:600,1');
    Route::get('/whatsapp/webhook/{webhookToken}', [WhatsappWebhookController::class, 'handle'])->middleware('throttle:200,1');
    Route::post('/whatsapp/webhook/{webhookToken}', [WhatsappWebhookController::class, 'handle'])->middleware('throttle:600,1');
});

Route::middleware('auth')->group(function () {
    Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('/profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::delete('/profile', [ProfileController::class, 'destroy'])->name('profile.destroy');
});

require __DIR__.'/auth.php';
