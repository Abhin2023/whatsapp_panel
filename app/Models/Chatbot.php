<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Chatbot extends Model
{
    protected $fillable = [
        'whatsapp_business_account_id',
        'created_by',
        'name',
        'keywords',
        'keyword_match_type',
        'nodes',
        'edges',
        'status',
    ];

    protected function casts(): array
    {
        return [
            'keywords' => 'array',
            'nodes' => 'array',
            'edges' => 'array',
        ];
    }

    public function waba(): BelongsTo
    {
        return $this->belongsTo(WhatsappBusinessAccount::class, 'whatsapp_business_account_id');
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function sessions(): HasMany
    {
        return $this->hasMany(ChatbotSession::class);
    }

    public function activeSessions(): HasMany
    {
        return $this->hasMany(ChatbotSession::class)->where('status', 'active');
    }

    public function isActive(): bool
    {
        return $this->status === 'active';
    }

    public function matchKeyword(string $text): bool
    {
        if (empty($this->keywords)) {
            return false;
        }

        $text = mb_strtolower(trim($text));
        $matchType = $this->keyword_match_type ?? 'exact';

        foreach ($this->keywords as $keyword) {
            $keyword = mb_strtolower(trim($keyword));
            if ($keyword === '' || $keyword === null) continue;

            if ($matchType === 'contains') {
                if (str_contains($text, $keyword)) return true;
            } else {
                if ($text === $keyword) return true;
                if (str_contains($keyword, '*')) {
                    $pattern = '/^' . str_replace('\*', '.*', preg_quote($keyword, '/')) . '$/i';
                    if (preg_match($pattern, $text)) return true;
                }
            }
        }

        return false;
    }

    public function getStartNode(): ?array
    {
        if (empty($this->nodes)) return null;

        foreach ($this->nodes as $node) {
            if (($node['type'] ?? '') === 'keyword') {
                return $node;
            }
        }

        return null;
    }

    public function getFirstNodeAfterStart(): ?array
    {
        $startNode = $this->getStartNode();
        if (!$startNode || empty($this->edges)) return null;

        $startNodeId = $startNode['id'];

        $outgoingEdge = collect($this->edges)->first(fn($e) => $e['source'] === $startNodeId);
        if (!$outgoingEdge) return null;

        $targetNodeId = $outgoingEdge['target'];
        return collect($this->nodes)->first(fn($n) => $n['id'] === $targetNodeId);
    }

    public function getNodeById(string $nodeId): ?array
    {
        if (empty($this->nodes)) return null;
        return collect($this->nodes)->first(fn($n) => $n['id'] === $nodeId);
    }

    public function getNodeByButtonReplyId(string $buttonReplyId): ?array
    {
        $sourceNodeId = explode(':', $buttonReplyId)[0] ?? null;
        if (!$sourceNodeId) return null;
        return $this->getNodeById($sourceNodeId);
    }
}
