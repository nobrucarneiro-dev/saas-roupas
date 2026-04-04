<?php

namespace App\Http\Requests\Auth;

use Illuminate\Foundation\Http\FormRequest;

class ResetarSenhaRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'token'                  => ['required', 'string'],
            'email'                  => ['required', 'string', 'email'],
            'nova_senha'             => ['required', 'string', 'min:8', 'confirmed'],
            'nova_senha_confirmation' => ['required', 'string'],
        ];
    }

    public function messages(): array
    {
        return [
            'token.required'                  => 'O token de redefinição é obrigatório.',
            'email.required'                  => 'O e-mail é obrigatório.',
            'email.email'                     => 'Informe um e-mail válido.',
            'nova_senha.required'             => 'A nova senha é obrigatória.',
            'nova_senha.min'                  => 'A nova senha deve ter no mínimo 8 caracteres.',
            'nova_senha.confirmed'            => 'A confirmação da senha não confere.',
            'nova_senha_confirmation.required' => 'A confirmação da nova senha é obrigatória.',
        ];
    }
}
