<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class AdminUser extends Model
{
    protected $table = 'tl_admin_users';

    protected $fillable = [
        'login',
        'password',
    ];

    public $timestamps = true;
}
