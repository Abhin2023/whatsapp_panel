# WhatsApp Dashboard - SaaS Platform

A production-grade WhatsApp Cloud API onboarding system built with Laravel 11 and React. Supports Multi-tenant SaaS architecture with Embedded Signup, messaging, templates, contacts, and analytics.

## Features

### Core Features
- **WhatsApp Embedded Signup** - OAuth flow for Meta Business verification
- **Multi-Account Support** - Multiple WABA per user
- **Real-time Messaging** - Send/receive WhatsApp messages
- **Template Management** - Create and manage message templates
- **Contact Management** - Import and manage contacts
- **Analytics Dashboard** - Message stats and conversation tracking
- **Webhook Handling** - Automatic message processing
- **Migration Support** - Import from other BSPs (Twilio, 360dialog, etc.)

### Dashboard Sections
- 📊 **Dashboard** - Analytics, stats, quick actions
- 💬 **Chat** - Conversation list, messaging interface
- 📝 **Templates** - Create/sync WhatsApp templates
- 👥 **Contacts** - Contact management
- ⚙️ **Settings** - Account info, phone numbers

---

## Installation

### Prerequisites
- PHP 8.3+
- MySQL 8.0+
- Node.js 18+
- Redis (for queues)
- Meta Developer Account

### 1. Clone & Install Dependencies

```bash
composer install
npm install
```

### 2. Environment Configuration

Create `.env` file:

```env
APP_NAME=WhatsApp_Dashboard
APP_ENV=local
APP_KEY=base64:your-generated-key
APP_URL=http://localhost

DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=whatsapp_dashboard
DB_USERNAME=root
DB_PASSWORD=

QUEUE_CONNECTION=redis
REDIS_HOST=127.0.0.1
REDIS_PORT=6379

# Meta Configuration
META_APP_ID=your_meta_app_id
META_APP_SECRET=your_meta_app_secret
META_REDIRECT_URI=http://localhost/whatsapp/embedded-signup/callback
META_VERIFY_TOKEN=your_webhook_verify_token
META_EMBEDDED_SIGNUP_CONFIG_ID=your_config_id
META_GRAPH_VERSION=v23.0
```

### 3. Generate Key & Migrate

```bash
php artisan key:generate
php artisan migrate
```

### 4. Start Development

```bash
# Terminal 1 - Laravel server
php artisan serve

# Terminal 2 - Queue worker
php artisan queue:work --queue=default,whatsapp

# Terminal 3 - Vite dev
npm run dev
```

Access dashboard at `http://localhost:8000`

---

## API Endpoints

### Authentication & Onboarding

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/whatsapp/embedded-signup/url` | Get OAuth URL |
| GET | `/whatsapp/embedded-signup/callback` | OAuth callback |
| POST | `/whatsapp/waba/create` | Create WABA |
| GET | `/whatsapp/wabas` | List WABAs |

### Phone Numbers

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/whatsapp/phone-numbers/{wabaId}` | List phone numbers |
| POST | `/whatsapp/register-number` | Register phone number |

### Webhooks

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/whatsapp/webhook` | Webhook verification |
| POST | `/whatsapp/webhook` | Receive webhooks |

### Messaging API

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/whatsapp/api/conversations/{wabaId}` | List conversations |
| GET | `/whatsapp/api/messages/{conversationId}` | Get messages |
| POST | `/whatsapp/api/send` | Send message |
| POST | `/whatsapp/api/send-template` | Send template |
| POST | `/whatsapp/api/close-conversation/{id}` | Close conversation |

### Templates API

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/whatsapp/api/templates/{wabaId}` | List templates |
| POST | `/whatsapp/api/templates/{wabaId}` | Create template |
| POST | `/whatsapp/api/templates/sync/{wabaId}` | Sync from Meta |
| DELETE | `/whatsapp/api/templates/{templateId}` | Delete template |

### Contacts API

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/whatsapp/api/contacts/{wabaId}` | List contacts |
| POST | `/whatsapp/api/contacts/{wabaId}` | Create contact |
| PUT | `/whatsapp/api/contacts/{contactId}` | Update contact |
| DELETE | `/whatsapp/api/contacts/{contactId}` | Delete contact |
| POST | `/whatsapp/api/contacts/import/{wabaId}` | Import from chat |

### Analytics API

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/whatsapp/api/analytics/{wabaId}` | Get analytics |

---

## Frontend Usage

### Onboarding Flow

1. Click **"Connect WhatsApp"**
2. Complete Meta OAuth in popup
3. Select/Create Business Manager
4. Select/Create WABA
5. Enter phone number
6. Start messaging

### Dashboard Features

#### Dashboard View
- Total messages sent/received
- Active conversations
- Quick action buttons
- Recent activity chart

#### Chat View
- Conversation list with search
- Real-time messaging
- Message status indicators
- Close conversations

#### Templates View
- Create local templates
- Sync from Meta
- Template categories (UTILITY, MARKETING, AUTHENTICATION)
- Status tracking (APPROVED, PENDING, REJECTED)

#### Contacts View
- Search contacts
- Add new contacts
- Import from conversations
- Custom fields support

#### Settings View
- WABA information
- Phone numbers with quality ratings
- Webhook configuration
- Token status

---

## Architecture

```
app/
├── Http/
│   ├── Controllers/
│   │   ├── WhatsAppController.php      # Main API controller
│   │   ├── WhatsAppSignupController.php # Onboarding
│   │   └── WhatsAppWebhookController.php
│   ├── Services/Meta/
│   │   ├── GraphApiService.php        # Meta API client
│   │   ├── TokenService.php        # OAuth tokens
│   │   ├── WabaService.php         # WABA management
│   │   ├── PhoneNumberService.php  # Phone numbers
│   │   ├── MigrationService.php    # Migration tracking
│   │   ├── WebhookService.php     # Webhook handling
│   │   ├── MessagingService.php  # Send/receive
│   │   ├── TemplateService.php   # Templates
│   │   ├── ContactService.php   # Contacts
│   │   └── EmbeddedSignupService.php
│   └── Jobs/
│       ├── SyncWhatsappAssetsJob.php
│       ├── SubscribeWebhookJob.php
│       ├── RegisterPhoneNumberJob.php
│       └── CheckMigrationStatusJob.php
└── Models/
    ├── WhatsappBusinessAccount.php
    ├── WhatsappPhoneNumber.php
    ├── WhatsappConversation.php
    ├── WhatsappMessage.php
    ├── WhatsappMessageTemplate.php
    ├── WhatsappContact.php
    ├── WhatsappMigration.php
    ├── WhatsappWebhookLog.php
    └── WhatsappAnalytic.php
```

---

## Database Schema

### Main Tables

```sql
whatsapp_business_accounts  -- WABA accounts
whatsapp_phone_numbers   -- Phone numbers
whatsapp_conversations   -- Chat conversations
whatsapp_messages     -- Message history
whatsapp_message_templates -- Templates
whatsapp_contacts    -- Contacts
whatsapp_analytics   -- Analytics
whatsapp_migrations  -- Migration tracking
whatsapp_webhook_logs -- Webhook events
```

---

## Security

### Token Encryption
All access tokens are encrypted before storage:
```php
Crypt::encryptString($token)
```

### Webhook Verification
- Verify `X-Hub-Signature-256`
- Verify challenge token

### Multi-Tenant Isolation
Each user only accesses their own:
- WABAs
- Phone numbers
- Conversations
- Contacts

---

## Queue Jobs

| Job | Queue | Description |
|-----|-------|-------------|
| SyncWhatsappAssetsJob | default | Sync WABA & phones |
| SubscribeWebhookJob | default | Subscribe to webhooks |
| RegisterPhoneNumberJob | default | Register phone |
| CheckMigrationStatusJob | default | Check migration |

---

## Meta Graph API Reference

### Key Endpoints

```
GET  /{version}/{waba_id}/messages        -- Send/get messages
GET  /{version}/{waba_id}/phone_numbers  -- List phone numbers
POST /{version}/{waba_id}/subscribed_apps  -- Subscribe webhooks
GET  /{version}/{waba_id}/message_templates -- List templates
POST /{version}/{phone_id}/register       -- Register phone
```

---

## Environment Variables

| Variable | Required | Description |
|---------|----------|-------------|
| META_APP_ID | Yes | Meta App ID |
| META_APP_SECRET | Yes | Meta App Secret |
| META_REDIRECT_URI | Yes | OAuth callback URL |
| META_VERIFY_TOKEN | Yes | Webhook verify token |
| META_EMBEDDED_SIGNUP_CONFIG_ID | No | Embedded signup config |
| META_GRAPH_VERSION | No | Graph API version (v23.0) |

---

## Troubleshooting

### Common Issues

1. **Webhook not working**
   - Check `META_VERIFY_TOKEN` in .env
   - Verify webhook URL is publicly accessible

2. **Token expired**
   - Re-authenticate via Embedded Signup
   - Implement token refresh flow

3. **Messages not sending**
   - Check phone number verification
   - Verify 24-hour window

4. **Queue not processing**
   - Start queue worker: `php artisan queue:work`
   - Check Redis connection

---

## License

MIT License