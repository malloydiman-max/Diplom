<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ConsultRequest extends Model
{
    protected $table = 'tl_consult_requests';

    protected $fillable = [
        'source',
        'name',
        'phone',
        'message',
        'specialist_id',
        'specialist_fio',
        'specialist_email',
        'service_title',
    ];
}
