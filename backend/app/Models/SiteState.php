<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SiteState extends Model
{
    protected $table = 'tl_site_state';

    public $incrementing = false;

    protected $keyType = 'int';

    protected $fillable = [
        'id',
        'profiles',
        'carousel_urls',
    ];

    protected function casts(): array
    {
        return [
            'id' => 'integer',
            'profiles' => 'array',
            'carousel_urls' => 'array',
        ];
    }
}
