# WhatsApp Dashboard — SaaS Platform

A production-grade, multi-tenant WhatsApp Cloud API dashboard built with **Laravel 13 + React 19 (Inertia.js)**.
Supports Meta Embedded Signup, real-time messaging, a visual chatbot flow builder, bulk campaign sending,
template management, and a super admin panel with subscription billing.

## Features

### 💬 Messaging
- Real-time conversation list with unread badges
- Send text messages & template messages
- 24-hour free-form window tracking (template-only outside window)
- Message status indicators (sent / delivered / read)
- Close conversations
- Auto-polling with Page Visibility API pauses when tab is hidden
- Rate-limited send routes (30/min)

### 🤖 Chatbot Builder
- Visual drag-and-drop flow builder powered by **React Flow**
- Node types:
  - **Keyword** — triggers flow on keyword match (Exact / Contains)
  - **Text** — sends a message; supports Reply buttons (connects to another node) & URL buttons (ends flow)
  - **Condition** — branching logic
  - **Template** — sends a WhatsApp template
- Keyword match modes: Exact (message === keyword) or Contains (str_contains)
- Activate/deactivate per WABA
- Node properties panel with inline editing
- Auto-sync keywords from flow to database for fast matching

### 📢 Campaigns (Bulk Messaging)
- Create campaigns from CSV / Excel import
- Template-based or free-text messages
- Per-campaign interval control (1–60 seconds between messages)
- **Chunked, cursor-based processing** — safe for 100k+ recipients:
  - `ProcessCampaignJob` processes 1 batch (50 recipients) per execution, then re-dispatches itself
  - Staggered delays within batch: `$i × interval_seconds`
  - Cursor (`lastProcessedId`) survives pause/resume (stored in Redis cache)
- **Auto rate-limiting** — per phone number cap (50 msg/sec) via Redis counter
- Proper retry on transient failure (3 attempts, 10s backoff)
- Pause / resume / reschedule
- Download delivery report as CSV
- Campaign counts updated atomically (`INCREMENT`)

### 📝 Templates
- Create, sync, and delete WhatsApp message templates
- Categories: `UTILITY`, `MARKETING`, `AUTHENTICATION`
- Status tracking: `APPROVED`, `PENDING`, `REJECTED`
- Media upload (images, documents) for header templates
- Sync from Meta Cloud API

### 👥 Contacts
- Search, add, edit, and delete contacts
- Import from conversation history
- Custom variable columns for campaign personalization

### 📊 Analytics
- Total messages sent / received
- Active conversations
- Conversation charts (7-day / 30-day views)
- Per-WABA analytics

### 🔐 Multi-Tenant & Subscriptions
- Full tenant isolation — users, WABAs, conversations, contacts, chatbots, campaigns
- Plan-based subscription system (monthly / yearly)
- Invite users with granular permissions (admin / agent / viewer)
- Scheduled command checks subscription expiry

### ⚙️ Settings
- Connected WABA list with phone numbers & quality rating
- Webhook status & configuration
- Manual connect or Embedded Signup OAuth flow
- Token status viewer

### 🛡️ Super Admin Panel
- Tenant management: view, suspend, extend subscription
- Plan CRUD: name, price, features, duration (monthly/yearly)
- Global stats: total tenants, active users, revenue
- Change tenant plan, extend trial

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | PHP 8.3+, Laravel 13 |
| Frontend | React 19, Inertia.js 2, Tailwind CSS 4 |
| Flow Builder | React Flow 12 (`@xyflow/react`) |
| Database | MySQL 8.0+ / MariaDB 10.6+ |
| Cache & Queue | Redis 6+ |
| OAuth | Meta Embedded Signup (Graph API v23.0) |
| Spreadsheets | PhpSpreadsheet |
| Assets | Vite 8 |

## Requirements

- PHP 8.3+
- MySQL 8.0+ / MariaDB 10.6+
- Node.js 18+
- Redis 6+
- Composer 2+
- Meta Developer Account with a WhatsApp app

## Quick Start

```bash
# 1. Clone and install dependencies
git clone <repo-url> whatsapp_dashboard
cd whatsapp_dashboard
composer install
npm install

# 2. Environment
cp .env.example .env
php artisan key:generate
# → edit .env with your DB, Redis, and Meta credentials

# 3. Database
php artisan migrate

# 4. Start all services (single terminal)
composer dev
```

Or start each service separately:

```bash
# Terminal 1 — Laravel dev server
php artisan serve

# Terminal 2 — Queue worker (required for campaigns & webhooks)
php artisan queue:work --queue=default,whatsapp --sleep=3 --tries=3

# Terminal 3 — Vite HMR
npm run dev
```

Open `http://localhost:8000`, register, and connect your WhatsApp account.

## Environment Configuration

```env
APP_NAME=WhatsApp_Dashboard
APP_ENV=local
APP_URL=http://localhost
APP_KEY=base64:...

DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=whatsapp_dashboard
DB_USERNAME=root
DB_PASSWORD=

QUEUE_CONNECTION=redis
SESSION_DRIVER=redis
CACHE_STORE=redis
REDIS_HOST=127.0.0.1
REDIS_PORT=6379
REDIS_PASSWORD=null

# Meta WhatsApp Cloud API
META_APP_ID=123456789
META_APP_SECRET=abc123def456
META_REDIRECT_URI=http://localhost/whatsapp/embedded-signup/callback
META_VERIFY_TOKEN=your_random_webhook_token
META_EMBEDDED_SIGNUP_CONFIG_ID=config_id_here
META_GRAPH_VERSION=v23.0
```

### All `META_*` Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `META_APP_ID` | Yes | Meta App ID from Developer Dashboard |
| `META_APP_SECRET` | Yes | Meta App Secret |
| `META_REDIRECT_URI` | Yes | OAuth callback (must match Meta allowlist) |
| `META_VERIFY_TOKEN` | Yes | Arbitrary string; used for webhook challenge |
| `META_EMBEDDED_SIGNUP_CONFIG_ID` | No | Embedded signup config ID (optional) |
| `META_GRAPH_VERSION` | No | API version (default `v23.0`) |

## Project Architecture

```
app/
├── Console/Commands/
│   └── CheckSubscriptionExpiry.php     # Daily cron
├── Http/
│   ├── Controllers/
│   │   ├── AuthController.php          # JWT-style auth
│   │   ├── WhatsAppController.php      # Messages, templates, contacts, analytics
│   │   ├── WhatsAppSignupController.php # Embedded signup OAuth
│   │   ├── WhatsAppWebhookController.php # Inbound webhooks
│   │   ├── ChatbotController.php        # Flow CRUD + activation
│   │   ├── CampaignController.php       # Campaign CRUD
│   │   ├── AdminController.php          # Tenant admin (users, invites, plans)
│   │   └── SuperAdminController.php     # Super admin panel
│   ├── Services/Meta/
│   │   ├── GraphApiService.php          # Low-level HTTP client
│   │   ├── TokenService.php             # Access token management
│   │   ├── MessagingService.php         # Send/receive messages
│   │   ├── WabaService.php              # WABA CRUD
│   │   ├── PhoneNumberService.php       # Phone number registration
│   │   ├── TemplateService.php          # Template sync
│   │   ├── ContactService.php           # Contact management
│   │   ├── WebhookService.php           # Webhook processing
│   │   ├── EmbeddedSignupService.php    # OAuth flow
│   │   └── MigrationService.php         # BSP migration
│   └── Services/
│       ├── CampaignService.php          # Campaign logic
│       └── ChatbotEngineService.php     # Runtime chatbot matching
├── Jobs/
│   ├── ProcessCampaignJob.php           # Campaign batch dispatcher
│   ├── SendCampaignMessageJob.php       # Send single message
│   ├── UpdateCampaignRecipientStatusJob.php # Webhook status callback
│   ├── SyncWhatsappAssetsJob.php        # Asset sync
│   ├── SubscribeWebhookJob.php          # Webhook subscription
│   └── RegisterPhoneNumberJob.php       # Phone number registration
└── Models/                              # Eloquent models (20+)
```

```
resources/js/
├── Pages/                     # Inertia page components
│   ├── Chat.jsx              # Conversation + messaging
│   ├── Chatbot.jsx           # Flow builder container
│   ├── Campaigns.jsx         # Campaign list + create
│   ├── Templates.jsx         # Template list
│   └── Settings.jsx          # WABA settings
├── Layouts/
│   ├── AuthenticatedLayout.jsx  # Main app shell
│   └── DashboardLayout.jsx     # Dashboard shell
├── components/
│   ├── chat/                 # ConversationList, MessageThread, MessageInput…
│   ├── chatbot/
│   │   ├── FlowBuilder.jsx        # React Flow canvas
│   │   ├── NodePalette.jsx        # Draggable node types
│   │   ├── PropertiesPanel.jsx    # Node editor
│   │   ├── ChatbotList.jsx        # Chatbot CRUD table
│   │   └── nodes/
│   │       ├── KeywordNode.jsx
│   │       ├── TextNode.jsx
│   │       ├── ConditionNode.jsx
│   │       └── TemplateNode.jsx
│   ├── templates/            # CreateTemplateModal, TemplatePreview
│   └── admin/                # User management, settings
└── hooks/
    └── usePageVisible.js     # Page Visibility API hook
```

## Chatbot Flow Builder

The chatbot is a visual flow-chart editor built on **React Flow**. Each chatbot can have multiple nodes
connected by edges. When an incoming message matches a keyword node, the engine executes the connected
node chain.

| Node Type | Purpose |
|-----------|---------|
| **Keyword** | Entry point; matches incoming message (Exact or Contains). Syncs `keywords` + `match_type` to DB for fast lookup |
| **Text** | Sends a static text reply. Supports **Reply buttons** (↩️) that connect to other nodes, and **URL buttons** (🔗) that send a link and end the flow |
| **Condition** | Evaluates variable conditions and branches |
| **Template** | Sends a pre-approved WhatsApp template |

### Button Types

- **Reply** — displayed as a quick-reply button on the customer's phone. When tapped, the edge
  connection determines the next node
- **URL** — displays a clickable link; the flow ends (no further nodes execute)

### Keyword Matching

| Mode | Behaviour |
|------|-----------|
| **Exact** (default) | `$message === $keyword` (case-sensitive) |
| **Contains** | `str_contains($message, $keyword)` |
| Wildcards | `*` and `%` work as SQL-like patterns in both modes |

**Note:** Wildcard mode combines both exact and contains: `str_starts_with($keyword, '*')` → switch to contains;
`str_ends_with($keyword, '*')` → switch to `str_starts_with`.

## Campaign Pipeline (Bulk Messaging)

The campaign system is designed for reliable bulk sending at scale (10k–1 lakh recipients).

### Architecture

```
User clicks Start
    │
    ▼
CampaignService::start()
    │ sets status = 'running'
    │ reads cursor from Cache (supports resume)
    ▼
ProcessCampaignJob              ← runs once, then re-dispatches itself
    │ 1. Fetch 50 pending recipients
    │ 2. Dispatch SendCampaignMessageJob per recipient
    │      with delay = i × interval_seconds (e.g. 0, 1, 2, …, 49s)
    │ 3. Save cursor to Redis
    │ 4. If more pending → re-dispatch self with delay
    │    If none → set status = 'completed'
    ▼
SendCampaignMessageJob           ← 3 retries, 10s backoff
    │ 1. Check recipient status (idempotent)
    │ 2. Cache campaign row (5 min TTL)
    │ 3. Rate limiter: Redis counter per WABA (50 msg/sec)
    │ 4. Call Meta API
    │ 5. Update recipient → sent/failed
    ▼
Meta sends status callback
    ▼
UpdateCampaignRecipientStatusJob → delivered / read
```

### Throughput

| Interval | 10,000 recipients | 100,000 recipients |
|----------|------------------|-------------------|
| 1 sec | ~2.8 hrs | ~28 hrs |
| 3 sec | ~8.3 hrs | ~83 hrs |
| Max (50/sec via rate limiter) | ~3.3 min | ~33 min |

The interval is controlled per-campaign in the UI. The Redis rate limiter acts as a safety cap
across concurrent campaigns sharing the same phone number.

## Deployment

### Production Server (Ubuntu / Debian)

```bash
# System dependencies
sudo apt update && sudo apt install -y nginx mysql-server redis-server \
  php8.3-fpm php8.3-mysql php8.3-xml php8.3-mbstring php8.3-curl \
  php8.3-redis php8.3-bcmath php8.3-gd composer

# Node (via NodeSource)
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo bash -
sudo apt install -y nodejs
```

### Nginx Virtual Host

```nginx
server {
    listen 80;
    server_name your-domain.com;
    root /var/www/whatsapp_dashboard/public;

    add_header X-Frame-Options "SAMEORIGIN";
    add_header X-Content-Type-Options "nosniff";

    index index.php;

    charset utf-8;

    location / {
        try_files $uri $uri/ /index.php?$query_string;
    }

    location = /favicon.ico { access_log off; log_not_found off; }
    location = /robots.txt  { access_log off; log_not_found off; }

    error_page 404 /index.php;

    location ~ \.php$ {
        fastcgi_pass unix:/var/run/php/php8.3-fpm.sock;
        fastcgi_param SCRIPT_FILENAME $realpath_root$fastcgi_script_name;
        include fastcgi_params;
    }

    location ~ /\.(?!well-known).* {
        deny all;
    }
}
```

### Supervisor (Queue Workers)

```ini
[program:whatsapp-worker]
process_name=%(program_name)s_%(process_num)02d
command=php /var/www/whatsapp_dashboard/artisan queue:work --queue=default,whatsapp --sleep=3 --tries=3 --max-time=3600
autostart=true
autorestart=true
stopasgroup=true
killasgroup=true
user=www-data
numprocs=2
redirect_stderr=true
stdout_logfile=/var/www/whatsapp_dashboard/storage/logs/worker.log
stopwaitsecs=3600
```

### Crontab

```cron
* * * * * cd /var/www/whatsapp_dashboard && php artisan schedule:run >> /dev/null 2>&1
```

### Post-Deploy Checklist

1. `.env` — set `APP_ENV=production`, `APP_DEBUG=false`, `APP_URL=https://…`
2. Set strong `META_VERIFY_TOKEN`
3. Run `php artisan optimize` (config cache, route cache, view cache)
4. Run `php artisan queue:restart`
5. Configure SSL (Certbot / Let's Encrypt)
6. Ensure webhook URL is publicly accessible at `https://your-domain.com/api/whatsapp/webhook`

## API Routes

### Authentication

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/login` | Login |
| POST | `/api/auth/register` | Register |
| GET | `/api/auth/me` | Current user |
| POST | `/api/auth/logout` | Logout |

### WhatsApp Onboarding

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/whatsapp/embedded-signup/url` | Get OAuth URL |
| GET/POST | `/api/whatsapp/embedded-signup/callback` | OAuth callback |
| POST | `/api/whatsapp/manual-connect` | Manual token connect |
| POST | `/api/whatsapp/waba/create` | Create WABA |
| GET | `/api/whatsapp/wabas` | List WABAs |
| GET | `/api/whatsapp/phone-numbers/{wabaId}` | List phone numbers |
| POST | `/api/whatsapp/register-number` | Register phone number |

### Webhooks

| Method | Endpoint | Description | Throttle |
|--------|----------|-------------|----------|
| GET | `/api/whatsapp/webhook` | Webhook verification | 200/min |
| POST | `/api/whatsapp/webhook` | Receive webhooks | 600/min |

### Messaging

| Method | Endpoint | Description | Throttle |
|--------|----------|-------------|----------|
| GET | `/api/whatsapp/conversations/{wabaId}` | List conversations | — |
| GET | `/api/whatsapp/messages/{conversationId}` | Get messages | — |
| POST | `/api/whatsapp/send` | Send text message | 30/min |
| POST | `/api/whatsapp/send-template` | Send template | 30/min |
| POST | `/api/whatsapp/conversations/{id}/read` | Mark read | — |
| POST | `/api/whatsapp/close-conversation/{id}` | Close conversation | — |
| GET | `/api/whatsapp/unread-count` | Total unread | — |

### Templates

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/whatsapp/templates/{wabaId}` | List templates |
| POST | `/api/whatsapp/templates/{wabaId}` | Create template |
| POST | `/api/whatsapp/templates/sync/{wabaId}` | Sync from Meta |
| POST | `/api/whatsapp/templates/upload-media/{wabaId}` | Upload header media |
| DELETE | `/api/whatsapp/templates/{templateId}` | Delete template |

### Contacts

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/whatsapp/contacts/{wabaId}` | List contacts |
| POST | `/api/whatsapp/contacts/{wabaId}` | Create contact |
| PUT | `/api/whatsapp/contacts/{contactId}` | Update contact |
| DELETE | `/api/whatsapp/contacts/{contactId}` | Delete contact |
| POST | `/api/whatsapp/contacts/import/{wabaId}` | Import from chat |

### Analytics

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/whatsapp/analytics/{wabaId}` | Get analytics |

### Chatbots

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/whatsapp/chatbots` | List chatbots |
| POST | `/api/whatsapp/chatbots` | Create chatbot |
| GET | `/api/whatsapp/chatbots/{id}` | Show chatbot with flow |
| PUT | `/api/whatsapp/chatbots/{id}` | Update flow + keywords |
| POST | `/api/whatsapp/chatbots/{id}/activate` | Activate |
| POST | `/api/whatsapp/chatbots/{id}/deactivate` | Deactivate |
| DELETE | `/api/whatsapp/chatbots/{id}` | Delete |
| GET | `/api/whatsapp/chatbots/{id}/export` | Export flow as JSON |
| POST | `/api/whatsapp/chatbots/import` | Import flow from JSON |

### Campaigns

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/whatsapp/campaigns` | List campaigns |
| POST | `/api/whatsapp/campaigns` | Create campaign |
| GET | `/api/whatsapp/campaigns/{id}` | Show with recipients |
| POST | `/api/whatsapp/campaigns/{id}/start` | Start / resume |
| POST | `/api/whatsapp/campaigns/{id}/pause` | Pause |
| DELETE | `/api/whatsapp/campaigns/{id}` | Delete |
| GET | `/api/whatsapp/campaigns/{id}/download` | Download CSV report |
| POST | `/api/whatsapp/campaigns/import-contacts` | Upload CSV/Excel |
| GET | `/api/whatsapp/campaigns/templates/list` | List available templates |

### Super Admin

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/super/stats` | Global stats |
| GET | `/api/super/plans` | List plans |
| POST | `/api/super/plans` | Create plan |
| PUT | `/api/super/plans/{id}` | Update plan |
| DELETE | `/api/super/plans/{id}` | Delete plan |
| GET | `/api/super/tenants` | List tenants |
| GET | `/api/super/tenants/{id}` | Tenant detail |
| PUT | `/api/super/tenants/{id}/status` | Suspend / activate |
| POST | `/api/super/tenants/{id}/extend` | Extend subscription |
| POST | `/api/super/tenants/{id}/change-plan` | Change plan |

## Database Schema

```
users                      — Auth + tenant_id
tenants                    — Multi-tenant organizations
plans                      — Subscription plans
subscriptions              — Tenant subscriptions
invitations                — Team invitations
whatsapp_business_accounts — Connected WABA accounts
whatsapp_phone_numbers     — Phone numbers per WABA
whatsapp_conversations     — Chat conversations
whatsapp_messages          — Message history
whatsapp_message_templates — WhatsApp templates
whatsapp_contacts          — Contact list
whatsapp_analytics         — Per-day analytics
whatsapp_migrations        — BSP migration records
whatsapp_webhook_logs      — Incoming webhook log
chatbots                   — Chatbot configurations + flow JSON
chatbot_sessions           — Active chatbot sessions per customer
campaigns                  — Campaigns
campaign_recipients        — Recipients per campaign (up to 100k+)
job_batches                — Queue batch tracking
```

## Security

- **Token encryption**: All Meta access tokens encrypted with `Crypt::encryptString()`
- **Webhook verification**: `X-Hub-Signature-256` header validated on every payload
- **Rate limiting**: Webhook POST 600/min, GET 200/min; send routes 30/min; campaign rate limiter 50/sec per WABA
- **Tenant isolation**: All queries scoped to `tenant_id`; users cannot cross tenants
- **Session/Cache/Queue**: Redis-backed (single source of truth)

## Troubleshooting

### Webhook not receiving messages
- Ensure `META_VERIFY_TOKEN` matches between `.env` and Meta Developer Dashboard
- Webhook URL must be **publicly accessible** (use ngrok for local testing)
- Check `storage/logs/laravel.log` for webhook payloads

### Messages not sending
- Verify phone number is registered and has `CONNECTED` status
- Free-form text only works within the **24-hour window** since last customer message
- Outside the window, use a pre-approved template
- Check `throttle:30,1` — are you sending faster than 30/min?

### Chatbot not triggering
- Ensure the chatbot is **activated** for the WABA
- Check keyword match type (Exact vs Contains) in the node properties
- Enable `LOG_LEVEL=debug` and check `storage/logs/laravel.log` for incoming message + match attempts

### Campaign stuck at "running"
- Is the queue worker running? `php artisan queue:work`
- Check `storage/logs/laravel.log` for `ProcessCampaignJob` errors
- The job sets status to `failed` automatically on permanent failure
- Campaign can be manually retried by starting it again

### Queue not processing
- Start the worker: `php artisan queue:work --queue=default,whatsapp`
- Verify Redis is running: `redis-cli ping` → `PONG`
- Check `.env`: `QUEUE_CONNECTION=redis` and `REDIS_*` values

### "Class not found" or white screen after deploy
- Run `composer dump-autoload`
- Run `php artisan optimize` (config:cache, route:cache, view:cache)

## License

MIT
