<?php

namespace App\Http\Services\Meta;

use App\Models\WhatsappBusinessAccount;
use App\Models\WhatsappContact;
use Illuminate\Support\Facades\Log;

class ContactService
{
    public function getContacts(int $wabaId, ?string $search = null): array
    {
        $query = WhatsappContact::where('whatsapp_business_account_id', $wabaId);

        if ($search) {
            $query->where(function ($q) use ($search) {
                $q->where('phone', 'like', "%{$search}%")
                    ->orWhere('name', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%")
                    ->orWhere('company', 'like', "%{$search}%");
            });
        }

        return $query->orderBy('name', 'asc')
            ->get()
            ->map(function ($contact) {
                return [
                    'id' => $contact->id,
                    'phone' => $contact->phone,
                    'name' => $contact->name,
                    'email' => $contact->email,
                    'company' => $contact->company,
                    'notes' => $contact->notes,
                    'custom_fields' => $contact->custom_fields,
                    'created_at' => $contact->created_at,
                    'updated_at' => $contact->updated_at,
                ];
            })
            ->toArray();
    }

    public function getContact(int $wabaId, string $phone): ?array
    {
        $contact = WhatsappContact::where('whatsapp_business_account_id', $wabaId)
            ->where('phone', $phone)
            ->first();

        if (!$contact) {
            return null;
        }

        return [
            'id' => $contact->id,
            'phone' => $contact->phone,
            'name' => $contact->name,
            'email' => $contact->email,
            'company' => $contact->company,
            'notes' => $contact->notes,
            'custom_fields' => $contact->custom_fields,
            'created_at' => $contact->created_at,
            'updated_at' => $contact->updated_at,
        ];
    }

    public function createContact(int $wabaId, array $data): array
    {
        $exists = WhatsappContact::where('whatsapp_business_account_id', $wabaId)
            ->where('phone', $data['phone'])
            ->exists();

        if ($exists) {
            return ['success' => false, 'error' => 'Contact already exists'];
        }

        $contact = WhatsappContact::create([
            'whatsapp_business_account_id' => $wabaId,
            'phone' => $data['phone'],
            'name' => $data['name'] ?? null,
            'email' => $data['email'] ?? null,
            'company' => $data['company'] ?? null,
            'notes' => $data['notes'] ?? null,
            'custom_fields' => $data['custom_fields'] ?? null,
        ]);

        Log::info('Contact created', [
            'contact_id' => $contact->id,
            'phone' => $data['phone'],
        ]);

        return [
            'success' => true,
            'contact' => [
                'id' => $contact->id,
                'phone' => $contact->phone,
            ],
        ];
    }

    public function updateContact(int $contactId, array $data): array
    {
        $contact = WhatsappContact::find($contactId);

        if (!$contact) {
            return ['success' => false, 'error' => 'Contact not found'];
        }

        $contact->update([
            'name' => $data['name'] ?? $contact->name,
            'email' => $data['email'] ?? $contact->email,
            'company' => $data['company'] ?? $contact->company,
            'notes' => $data['notes'] ?? $contact->notes,
            'custom_fields' => $data['custom_fields'] ?? $contact->custom_fields,
        ]);

        return [
            'success' => true,
            'contact' => [
                'id' => $contact->id,
                'phone' => $contact->phone,
            ],
        ];
    }

    public function deleteContact(int $contactId): array
    {
        $contact = WhatsappContact::find($contactId);

        if (!$contact) {
            return ['success' => false, 'error' => 'Contact not found'];
        }

        $contact->delete();

        return ['success' => true];
    }

    public function importFromConversations(int $wabaId): array
    {
        $conversations = \App\Models\WhatsappConversation::where('whatsapp_business_account_id', $wabaId)
            ->whereNotNull('customer_name')
            ->get();

        $imported = 0;

        foreach ($conversations as $conv) {
            $exists = WhatsappContact::where('whatsapp_business_account_id', $wabaId)
                ->where('phone', $conv->customer_phone)
                ->exists();

            if (!$exists) {
                WhatsappContact::create([
                    'whatsapp_business_account_id' => $wabaId,
                    'phone' => $conv->customer_phone,
                    'name' => $conv->customer_name,
                ]);
                $imported++;
            }
        }

        Log::info('Contacts imported from conversations', [
            'waba_id' => $wabaId,
            'count' => $imported,
        ]);

        return [
            'success' => true,
            'imported' => $imported,
        ];
    }
}