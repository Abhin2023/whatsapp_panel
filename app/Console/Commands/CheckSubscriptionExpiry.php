<?php

namespace App\Console\Commands;

use App\Models\Subscription;
use App\Models\Tenant;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Log;

#[Signature('subscriptions:check-expiry')]
#[Description('Check and expire subscriptions that have passed their expiry date')]
class CheckSubscriptionExpiry extends Command
{
    public function handle()
    {
        $expired = Subscription::where('status', 'active')
            ->whereNotNull('expires_at')
            ->where('expires_at', '<', now())
            ->get();

        $count = 0;
        foreach ($expired as $subscription) {
            $subscription->update(['status' => 'expired']);

            Tenant::where('id', $subscription->tenant_id)
                ->where('status', 'active')
                ->update(['status' => 'suspended']);

            Log::info('Subscription expired', [
                'subscription_id' => $subscription->id,
                'tenant_id' => $subscription->tenant_id,
                'plan_name' => $subscription->plan_name,
            ]);

            $count++;
        }

        $this->info("Expired {$count} subscription(s).");

        return Command::SUCCESS;
    }
}
