<?php

return [
    'app_id' => env('META_APP_ID'),
    'app_secret' => env('META_APP_SECRET'),
    'redirect_uri' => env('META_REDIRECT_URI'),
    'verify_token' => env('META_VERIFY_TOKEN'),
    'embedded_signup_config_id' => env('META_EMBEDDED_SIGNUP_CONFIG_ID'),
    'graph_version' => env('META_GRAPH_VERSION', 'v23.0'),
    'webhook_url' => env('META_WEBHOOK_URL'),
];