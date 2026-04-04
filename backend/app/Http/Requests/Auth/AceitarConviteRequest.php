<?php

namespace App\Http\Requests\Auth;

use Illuminate\Foundation\Http\FormRequest;

class AceitarConviteRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'token'                 => ['required', 'string'],
            'name'                  => ['required', 'string', 'max:255'],
            'password'              => ['required', 'string', 'min:8', 'confirmed'],
        ];
    }

    public function messages(): array
    {
        return [
            'token.required'                => 'O token do convite é obrigatório.',
            'name.required'                 => 'O nome é obrigatório.',
            'password.required'             => 'A senha é obrigatória.',
            'password.min'                  => 'A senha deve ter pelo menos 8 caracteres.',
            'password.confirmed'            => 'A confirmação de senha não confere.',
        ];
    }
}
