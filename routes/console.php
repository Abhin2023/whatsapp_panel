<?php

use Illuminate\Support\Facades\Schedule;
use App\Console\Commands\CheckSubscriptionExpiry;

Schedule::command('subscriptions:check-expiry')->daily();

// Keep default inspire command
Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');
